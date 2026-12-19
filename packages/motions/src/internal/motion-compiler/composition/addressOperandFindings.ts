import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

/**
 * Address the findings of an operation that reads only its props under the
 * operand that holds them, as an operation given its path addresses its own:
 * `<path>.props.<field>` on both the axis and the path.
 *
 * @param path The operand's address.
 * @param result The operation's outcome, its findings on its props' fields.
 * @returns The same outcome with each finding addressed under the operand.
 */
export function addressOperandFindings<Value, Partial>(
  path: string,
  result: IAutoMovieResult<Value, IAutoMovieMotionError, Partial>,
): IAutoMovieResult<Value, IAutoMovieMotionError, Partial> {
  const moved = (
    findings: readonly IAutoMovieMotionError[],
  ): IAutoMovieMotionError[] =>
    findings.map((finding: IAutoMovieMotionError): IAutoMovieMotionError => ({
      ...finding,
      axis: `${path}.props.${finding.axis}`,
      path: `${path}.props.${finding.path}`,
    }));
  const warnings: Pick<typeof result, "warnings"> =
    result.warnings === undefined ? {} : { warnings: moved(result.warnings) };
  return result.success
    ? { ...result, ...warnings }
    : { ...result, ...warnings, errors: moved(result.errors) };
}
