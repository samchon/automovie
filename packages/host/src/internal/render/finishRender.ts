import type {
  IAutoMovieErrorBase,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

import type { IRenderRelease } from "./IRenderRelease";

/**
 * Run a render and release what it holds, however it ends.
 *
 * Every release runs once, in the order of the list, also after another one failed. A release
 * that fails never replaces what the render says: its finding joins the result, as a warning
 * beside a success and as an error beside a failure. A render that throws stays the cause.
 */
export async function finishRender<Value, Failure extends IAutoMovieErrorBase, Fallback>(
  render: () => Promise<IAutoMovieResult<Value, Failure, Fallback>>,
  releases: readonly IRenderRelease[],
): Promise<IAutoMovieResult<Value, Failure | IAutoMovieVideoEncodingError, Fallback>> {
  let result: IAutoMovieResult<Value, Failure, Fallback>;
  try {
    result = await render();
  } catch (error: unknown) {
    const failed: readonly IFailedRelease[] = await releaseAll(releases);
    if (failed.length === 0) throw error;
    throw new AggregateError(
      [error, ...failed.map(({ cause }): unknown => cause)],
      "The render and its cleanup failed.",
      { cause: error },
    );
  }
  const findings: readonly IAutoMovieVideoEncodingError[] = (await releaseAll(releases)).map(
    ({ path, cause }): IAutoMovieVideoEncodingError => ({
      domain: "video-encoding",
      kind: "cleanup",
      severity: result.success ? "warning" : "error",
      path,
      value: cause,
      expected: "The render releases its host and its temporary files.",
      reason: cause instanceof Error ? cause.message : String(cause),
      fix: "Address the reported cleanup failure before retrying.",
    }),
  );
  if (findings.length === 0) return result;
  return result.success
    ? { ...result, warnings: [...(result.warnings ?? []), ...findings] }
    : { ...result, errors: [...result.errors, ...findings] };
}

async function releaseAll(
  releases: readonly IRenderRelease[],
): Promise<readonly IFailedRelease[]> {
  const failed: IFailedRelease[] = [];
  for (const { path, release } of releases)
    try {
      await release();
    } catch (cause: unknown) {
      failed.push({ path, cause });
    }
  return failed;
}

interface IFailedRelease {
  readonly path: string;
  readonly cause: unknown;
}
