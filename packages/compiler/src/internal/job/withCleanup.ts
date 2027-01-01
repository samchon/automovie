import type { IAutoMovieCompilerJobRequest } from "../../session";

const CLEANUP = Symbol.for("automovie.compiler.trial.cleanup");

/** Let mandatory cleanup finish and account for its work without replacing the primary failure. */
export function withCleanup<T>(
  trial: IAutoMovieCompilerJobRequest.ITrial | undefined,
  run: () => T,
): T {
  const control = trial && (trial as unknown as Record<symbol, { enter(): void; exit(): void } | undefined>)[CLEANUP];
  if (!control) return run();
  control.enter();
  try {
    return run();
  } finally {
    control.exit();
  }
}
