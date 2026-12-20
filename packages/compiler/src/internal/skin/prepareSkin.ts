import { AutoMovieHumanModel } from "@automovie/human";
import type { IAutoMovieModelProducts } from "@automovie/interface";

import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IAutoMovieCompilerSkinRequest, IAutoMovieCompilerStorage } from "../../session";
import { digest } from "../content";
import type { IDatabase } from "../database";
import { finding } from "../diagnostics";
import type { IPending } from "./IPending";

export function prepareSkin(
  database: IDatabase,
): (entry: string, request: IAutoMovieCompilerSkinRequest) => ReturnType<AutoMovieCompiler["prepareSkin"]> {
  const queues: WeakMap<IAutoMovieCompilerStorage, Map<string, IPending>> = new WeakMap();
  return async function prepare(
    entry: string,
    request: IAutoMovieCompilerSkinRequest,
  ): ReturnType<AutoMovieCompiler["prepareSkin"]> {
    const { storage, maximumBytes, replace, run }: IAutoMovieCompilerSkinRequest = request;
    const preparation: IAutoMovieModelProducts.ISkinPreparation = structuredClone(request.preparation);
    const identity: string = preparation.identity;
    const source: object | undefined = database.snapshot(entry);
    const signal: AbortSignal = database.signal;
    function failure(
      kind: IAutoMovieCompilerSkinRequest.IFailure["type"] | "storage" | "stale" | "archive",
      reason: string,
    ): Awaited<ReturnType<AutoMovieCompiler["prepareSkin"]>> {
      return { success: false, value: null, errors: [finding(kind, ["skin"], [], identity,
        "A verified archive for the active skin preparation", reason,
        kind === "stale" ? "Submit the current skin preparation." : "Correct the preparation or child operation before retrying.")] };
    }
    function stale(): boolean {
      return signal.aborted || database.snapshot(entry) !== source;
    }
    function valid(bytes: Uint8Array): boolean {
      return bytes.length <= maximumBytes && AutoMovieHumanModel.verifyArchive(preparation, bytes);
    }
    async function produce(): ReturnType<AutoMovieCompiler["prepareSkin"]> {
      if (stale()) return failure("stale", "The active source changed.");
      let stored: IAutoMovieCompilerStorage.IStored | null;
      try {
        stored = await storage.read(identity);
      } catch (error) {
        return failure(stale() ? "stale" : "storage", String(error));
      }
      if (stale()) return failure("stale", "The source changed during the archive read.");
      if (!replace && stored && stored.size === stored.bytes.length && valid(stored.bytes))
        return { success: true, value: { identity, archive: new Uint8Array(stored.bytes) } };
      let result: IAutoMovieModelProducts.ISkinArchive | IAutoMovieCompilerSkinRequest.IFailure;
      try {
        result = await run(structuredClone(preparation), signal);
      } catch (error) {
        return failure(stale() ? "stale" : "report", String(error));
      }
      if (stale()) return failure("stale", "The source changed during skin preparation.");
      if ("type" in result) return failure(result.type, result.message);
      if (result.identity !== identity || !valid(result.archive))
        return failure("archive", "The child returned an invalid, oversized or mismatched skin archive.");
      const archive: Uint8Array<ArrayBuffer> = new Uint8Array(result.archive);
      try {
        const accepted: boolean = await storage.store({
          address: identity, bytes: archive.slice(), expected: stored?.generation ?? null,
        });
        if (!accepted || stale()) return failure("stale", "The source or archive generation changed.");
      } catch (error) {
        return failure(stale() ? "stale" : "storage", String(error));
      }
      return { success: true, value: { identity, archive } };
    }

    if (!source || signal.aborted) return failure("stale", "The compiler session is closed.");
    if (!Number.isSafeInteger(maximumBytes) || maximumBytes < 0)
      return failure("archive", "The byte limit must be a nonnegative integer.");
    if (!AutoMovieHumanModel.verifyPreparation(preparation, digest))
      return failure("archive", "The preparation identity does not match its inputs.");
    let queue: Map<string, IPending> | undefined = queues.get(storage);
    if (!queue) queues.set(storage, (queue = new Map()));
    const prior: IPending | undefined = queue.get(identity);
    if (prior && !replace && prior.source === source && prior.limit === maximumBytes)
      return structuredClone(await prior.work);
    const work: ReturnType<AutoMovieCompiler["prepareSkin"]> =
      (prior?.work ?? Promise.resolve()).then(produce, produce);
    queue.set(identity, { work, limit: maximumBytes, source });
    try {
      return structuredClone(await work);
    } finally {
      if (queue.get(identity)?.work === work) queue.delete(identity);
    }
  };
}
