import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieError,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

/**
 * Hand on what was made from a part, with all that is wrong with the part.
 *
 * @param part What it was made from.
 * @param value What was made, or `null` where the part left nothing to make it from.
 * @param own What is wrong with the making itself. Absent: nothing.
 */
export function passDressingFindings<
  T,
  Finding extends IAutoMovieError = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
>(
  part: IAutoMovieResult<unknown, Finding, unknown>,
  value: T | null,
  own?: IAutoMovieResult<unknown, Finding, unknown>,
): IAutoMovieResult<T, Finding, T | null> {
  const parts = own ? [part, own] : [part];
  const errors: readonly Finding[] = parts.flatMap((one) => (one.success
    ? []
    : one.errors));
  const warnings: readonly Finding[] = parts.flatMap(
    (one) => one.warnings ?? [],
  );
  const beside = warnings.length ? { warnings } : {};
  return value === null || errors.length
    ? { success: false, value, errors, ...beside }
    : { success: true, value, ...beside };
}
