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
  const queues: Map<IAutoMovieCompilerStorage, Map<string, IPendingJob>> = new Map();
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
    async function verify(input: Uint8Array): Promise<Uint8Array<ArrayBuffer> | string> {
      if (input.length > maximumBytes)
        return `The result holds ${input.length} bytes, and at most ${maximumBytes} are accepted.`;
      // Neither the producer nor the verifier owns the snapshot we publish.
      const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(input);
      return (await request.verify(bytes.slice())) ?? bytes;
    }
    let generation: string | null = null;
    let offered: IAutoMovieCompilerJobRequest.IResult | undefined;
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
        const cached: Uint8Array<ArrayBuffer> | string = await verify(stored.bytes);
        if (stale())
          return failure("stale", "The session closed while verifying the stored result.");
        if (typeof cached !== "string") {
          generation = stored.generation;
          return { success: true, value: { identity, bytes: cached } };
        }
      }
      return build(stored?.generation ?? null);
    }
    async function build(expected: string | null): ReturnType<AutoMovieCompiler["runJob"]> {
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
      const bytes: Uint8Array<ArrayBuffer> | string = await verify(result.bytes);
      if (stale())
        return failure("stale", "The session closed while verifying the job result.");
      if (typeof bytes === "string") return failure("result", bytes);
      try {
        const accepted: boolean = await storage.store({
          address,
          bytes: bytes.slice(),
          expected,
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
    const share: IPendingJob | undefined = prior && (!replace || prior.replace) && prior.limit === maximumBytes
      ? prior
      : undefined;
    if (share && share.verify === request.verify)
      return structuredClone(await share.work);
    async function join(previous: IPendingJob): ReturnType<AutoMovieCompiler["runJob"]> {
      const shared: Awaited<typeof previous.work> = await previous.work;
      const product: IAutoMovieCompilerJobRequest.IResult | undefined = shared.value ?? previous.offered;
      if (!product) return shared;
      if (stale()) return failure("stale", "The session closed before verifying the shared result.");
      const refused: string | null = await request.verify(product.bytes.slice());
      if (stale()) return failure("stale", "The session closed while verifying the shared result.");
      if (refused === null) {
        generation = previous.generation;
        return { success: true, value: product };
      }
      if (previous.generation !== null) return build(previous.generation);
      offered = product;
      return failure("result", refused);
    }
    const work: ReturnType<AutoMovieCompiler["runJob"]> = share
      ? join(share)
      : (prior?.work.catch(() => undefined) ?? Promise.resolve()).then(produce);
    queue.set(address, {
      work, limit: maximumBytes, replace: share?.replace ?? !!replace, verify: request.verify,
      get generation(): string | null { return generation; },
      get offered(): IAutoMovieCompilerJobRequest.IResult | undefined { return offered; },
    });
    try {
      return structuredClone(await work);
    } finally {
      if (queue.get(address)?.work === work) queue.delete(address);
      if (queue.size === 0) queues.delete(storage);
    }
  };
}
