import type { IAutoMovieModelProducts } from "@automovie/interface";

import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IAutoMovieCompilerSkinRequest, IAutoMovieCompilerStorage } from "../../session";
import type { IDatabase } from "../database";
import { finding } from "../diagnostics";
import { skinAddress } from "./skinAddress";
import type { IPending } from "./IPending";
import type { ISkinJob } from "./ISkinJob";

export function createSkinQueue(
  database: IDatabase,
): (entry: string, request: ISkinJob) => ReturnType<AutoMovieCompiler["prepareSkin"]> {
  const queues: WeakMap<IAutoMovieCompilerStorage, Map<string, IPending>> = new WeakMap();
  return async function prepare(
    entry: string,
    request: ISkinJob,
  ): ReturnType<AutoMovieCompiler["prepareSkin"]> {
    const { storage, maximumBytes, replace, run, identity }: ISkinJob = request;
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
      return bytes.length <= maximumBytes && request.verifyOutput(bytes);
    }
    async function produce(): ReturnType<AutoMovieCompiler["prepareSkin"]> {
      if (stale()) return failure("stale", "The active source changed.");
      let stored: IAutoMovieCompilerStorage.IStored | null;
      try {
        stored = await storage.read(address);
      } catch (error) {
        return failure(stale() ? "stale" : "storage", String(error));
      }
      if (stale()) return failure("stale", "The source changed during the archive read.");
      if (!replace && stored && stored.size === stored.bytes.length && valid(stored.bytes))
        return { success: true, value: { identity, archive: new Uint8Array(stored.bytes) } };
      let result: IAutoMovieModelProducts.ISkinArchive | IAutoMovieCompilerSkinRequest.IFailure;
      try {
        result = await run(signal);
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
          address, bytes: archive.slice(), expected: stored?.generation ?? null,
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
    if (!request.verifyInput())
      return failure("archive", "The preparation identity does not match its inputs.");
    const address: string = skinAddress(identity, request.sdkIdentity);
    let queue: Map<string, IPending> | undefined = queues.get(storage);
    if (!queue) queues.set(storage, (queue = new Map()));
    const prior: IPending | undefined = queue.get(address);
    if (prior && (!replace || prior.replace) && prior.source === source && prior.limit === maximumBytes)
      return structuredClone(await prior.work);
    // Wait for either outcome of the prior job. Only its own caller receives its failure.
    const ready = prior ? prior.work.catch(() => undefined) : Promise.resolve();
    const work: ReturnType<AutoMovieCompiler["prepareSkin"]> = ready.then(produce);
    queue.set(address, { work, limit: maximumBytes, source, replace: !!replace });
    try {
      return structuredClone(await work);
    } finally {
      if (queue.get(address)?.work === work) queue.delete(address);
    }
  };
}
