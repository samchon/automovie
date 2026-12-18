import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { prepareHumanAuthoringResult } from "../part-composition/prepareHumanAuthoringResult";

type PreparedResult = IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
>;

/** Build dependent action parts only after support is admitted. */
export function prepareHumanSupportedAction(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<string>,
  support: IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedPart | null>,
  prepare: (base: IAutoMovieMotionHumanPreparedPart) =>
    IAutoMovieMotionHumanPrepared | PreparedResult,
): PreparedResult {
  if (support.success) {
    const base: IAutoMovieMotionHumanPreparedPart = support.value;
    const supplied: IAutoMovieResult<
      IAutoMovieMotionHumanPrepared | PreparedResult,
      IAutoMovieMotionError,
      null
    > = readHumanValidation(context, (): ReturnType<typeof prepare> =>
      prepare(base),
    );
    const placed: PreparedResult = !supplied.success
      ? supplied
      : "success" in supplied.value
        ? supplied.value
        : { success: true, value: supplied.value };
    const warnings: IAutoMovieMotionError[] = [
      ...(support.warnings ?? []),
      ...(placed.warnings ?? []),
    ];
    const result: PreparedResult = warnings.length === 0
      ? placed
      : { ...placed, warnings };
    if (result.success || result.value !== null) return result;
    return retain(result, base);
  }
  if (support.value === null) return { ...support, value: null };
  return retain(support, support.value);

  function retain(
    failure: IAutoMovieResult.IFailure<unknown, IAutoMovieMotionError>,
    base: IAutoMovieMotionHumanPreparedPart & Partial<Pick<IAutoMovieMotionHumanPrepared, "end">>,
  ): IAutoMovieResult.IFailure<IAutoMovieMotionHumanPrepared | null, IAutoMovieMotionError> {
    const displayed: PreparedResult = prepareHumanAuthoringResult(
      context,
      {
        phases: {
          end: base.end ?? phases.end,
          events: (): [] => [],
        },
        base,
        parts: [],
      },
    );
    const warnings: IAutoMovieMotionError[] = [
      ...(failure.warnings ?? []),
      ...(displayed.warnings ?? []),
    ];
    return {
      ...failure,
      value: displayed.value,
      errors: displayed.success
        ? failure.errors
        : [...failure.errors, ...displayed.errors],
      ...(warnings.length === 0 ? {} : { warnings }),
    };
  }
}
