import type { AutoMovieCompiler, IAutoMovieCompilerJobRequest } from "@automovie/compiler";

import { PAGE_ARCHIVE_BYTES } from "./PAGE_ARCHIVE_BYTES";

/**
 * Share one compiler handout only among the HTTP writers for one program,
 * producer and input. These writers never mutate it. A forced request starts
 * a new generation, and an older writer cannot remove its successor.
 */
export function createResolvedArchiveDelivery(
  acquire: (bytes: number) => Promise<() => void>,
  signal: AbortSignal,
): (
  key: string,
  replace: boolean,
  run: () => Promise<IResult>,
  write: (result: IResult) => Promise<void>,
  trial?: IAutoMovieCompilerJobRequest.ITrial,
) => Promise<void> {
  const jobs: Map<string, IJob> = new Map();
  return async (key, replace, run, write, trial) => {
    trial?.debit("dependencies");
    let job = jobs.get(key);
    if (!job || (replace && (!job.replace || job.settled))) {
      const next: IJob = {
        replace,
        writers: 0,
        settled: false,
        result: acquire(PAGE_ARCHIVE_BYTES).then((release) => {
          next.release = release;
          if (trial) next.releaseAdmission = trial.reserve(PAGE_ARCHIVE_BYTES, "admission");
          signal.throwIfAborted();
          return run();
        }).finally(() => {
          // A slow writer retains the buffer, but a later repair must
          // replace a completed result even if that result was a repair.
          next.settled = true;
        }),
      };
      jobs.set(key, next);
      job = next;
      if (trial) next.trial = trial;
    } else trial?.dispatch("joins");
    ++job.writers;
    try {
      const result = await job.result;
      signal.throwIfAborted();
      // The first writer adopts the handout. Later writers share that
      // backing even if its original HTTP request has disconnected.
      if (job.trial && result.success && !job.drop)
        job.drop = job.trial.hold(result.value.bytes.buffer);
      trial?.dispatch("writes");
      if (result.success) trial?.debit("traversed", result.value.bytes.length);
      await write(result);
    } finally {
      if (--job.writers === 0) {
        if (jobs.get(key) === job) jobs.delete(key);
        job.drop?.();
        job.releaseAdmission?.();
        job.release?.();
      }
    }
  };
}

type IResult = Awaited<ReturnType<AutoMovieCompiler["runJob"]>>;

interface IJob {
  readonly replace: boolean;
  readonly result: Promise<IResult>;
  writers: number;
  settled: boolean;
  release?: () => void;
  trial?: IAutoMovieCompilerJobRequest.ITrial;
  releaseAdmission?: () => void;
  drop?: () => void;
}
