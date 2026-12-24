import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

/**
 * What a result says is wrong, its errors before its warnings.
 *
 * That nobody stated how rough or what colour a part is says nothing about the
 * statement a test checks, and nearly every model has it. It is left out, so that
 * it neither stands for the fault a test expects nor hides that one is missing.
 */
export function listArchetypeFaults<Finding extends IAutoMovieError>(
  result: IAutoMovieResult<unknown, Finding, unknown>,
): readonly Finding[] {
  return [
    ...(result.success ? [] : result.errors),
    ...(result.warnings ?? []).filter(({ path }) => !LOOK.test(path)),
  ];
}

/** Where a warning says that a look is not stated. */
const LOOK: RegExp = /\.(?:roughness|color)$/;
