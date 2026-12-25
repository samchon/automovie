import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type {
  IAutoMovieCompilerJobRequest,
  IAutoMovieCompilerStorage,
} from "../../session";
import { finding } from "../diagnostics";
import type { IDatabase } from "../records/IDatabase";
import type { IPendingJob } from "./IPendingJob";
import { jobAddress } from "./jobAddress";

/** Join equal jobs of a session, and put a forced one behind the work before it. */
export function createJobQueue(
  database: IDatabase,
): (
  entry: string,
  request: IAutoMovieCompilerJobRequest,
) => ReturnType<AutoMovieCompiler["runJob"]> {
  const queues: WeakMap<IAutoMovieCompilerStorage, Map<string, IPendingJob>> = new WeakMap();
  return async function enqueue(
    entry: string,
    request: IAutoMovieCompilerJobRequest,
  ): ReturnType<AutoMovieCompiler["runJob"]> {
    const { name, identity, storage, maximumBytes, replace }: IAutoMovieCompilerJobRequest = request;
    const signal: AbortSignal = database.signal;
    function failure(
      kind: IAutoMovieCompilerJobRequest.FindingKind,
      reason: string,
    ): Awaited<ReturnType<AutoMovieCompiler["runJob"]>> {
      return {
        success: false,
        value: null,
        errors: [
          finding(
            kind,
            [name],
            [],
            identity,
            `A verified result of ${name} for this identity`,
            reason,
            kind === "stale"
              ? "Ask again in an open session."
              : "Correct the request or its job before asking again.",
          ),
        ],
      };
    }
    function stale(): boolean {
      return signal.aborted || !database.snapshot(entry);
    }
    async function refusal(bytes: Uint8Array): Promise<string | null> {
      return bytes.length > maximumBytes
        ? `The result holds ${bytes.length} bytes, and at most ${maximumBytes} are accepted.`
        : await request.verify(bytes);
    }
    async function produce(): ReturnType<AutoMovieCompiler["runJob"]> {
      if (stale()) return failure("stale", "The session closed.");
      let stored: IAutoMovieCompilerStorage.IStored | null;
      try {
        stored = await storage.read(address);
      } catch (error) {
        return failure(stale() ? "stale" : "storage", String(error));
      }
      if (stale())
        return failure("stale", "The session closed during the read of the store.");
      if (!replace && stored && stored.size === stored.bytes.length) {
        const cachedRefused: string | null = await refusal(stored.bytes);
        if (stale())
          return failure("stale", "The session closed while verifying the stored result.");
        if (cachedRefused === null)
          return { success: true, value: { identity, bytes: new Uint8Array(stored.bytes) } };
      }
      let result: IAutoMovieCompilerJobRequest.IResult | IAutoMovieCompilerJobRequest.IFailure;
      try {
        result = await request.run(signal);
      } catch (error) {
        return failure(stale() ? "stale" : "run", String(error));
      }
      if (stale())
        return failure("stale", "The session closed while the job ran.");
      if ("stage" in result)
        return failure("run", `${result.stage}: ${result.message}`);
      if (result.identity !== identity)
        return failure("result", `The job reported the identity ${result.identity}.`);
      const refused: string | null = await refusal(result.bytes);
      if (stale())
        return failure("stale", "The session closed while verifying the job result.");
      if (refused !== null) return failure("result", refused);
      const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(result.bytes);
      try {
        const accepted: boolean = await storage.store({
          address,
          bytes: bytes.slice(),
          expected: stored?.generation ?? null,
        });
        if (!accepted || stale())
          return failure("stale", "The session closed or another process stored a result.");
      } catch (error) {
        return failure(stale() ? "stale" : "storage", String(error));
      }
      return { success: true, value: { identity, bytes } };
    }

    if (stale()) return failure("stale", "The session is closed.");
    if (!Number.isSafeInteger(maximumBytes) || maximumBytes < 0)
      return failure("result", "The byte limit must be a nonnegative integer.");
    const address: string = jobAddress(name, identity, request.sdkIdentity);
    let queue: Map<string, IPendingJob> | undefined = queues.get(storage);
    if (!queue) queues.set(storage, (queue = new Map()));
    const prior: IPendingJob | undefined = queue.get(address);
    if (prior && (!replace || prior.replace) && prior.limit === maximumBytes)
      return structuredClone(await prior.work);
    // Wait for either outcome of the prior job. Only its own caller receives its failure.
    const ready: Promise<unknown> = prior
      ? prior.work.catch(() => undefined)
      : Promise.resolve();
    const work: ReturnType<AutoMovieCompiler["runJob"]> = ready.then(produce);
    queue.set(address, { work, limit: maximumBytes, replace: !!replace });
    try {
      return structuredClone(await work);
    } finally {
      if (queue.get(address)?.work === work) queue.delete(address);
    }
  };
}
