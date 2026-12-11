import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";

type IPreparedResult = IAutoMovieResult<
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
    IAutoMovieMotionHumanPrepared | IPreparedResult,
): IPreparedResult {
  if (support.success) {
    const base: IAutoMovieMotionHumanPreparedPart = support.value;
    const supplied: IAutoMovieResult<
      IAutoMovieMotionHumanPrepared | IPreparedResult,
      IAutoMovieMotionError,
      null
    > = readHumanValidation(context, () => prepare(base));
    const placed: IPreparedResult = !supplied.success
      ? supplied
      : "success" in supplied.value
        ? supplied.value
        : { success: true, value: supplied.value };
    const warnings: IAutoMovieMotionError[] = [
      ...(support.warnings ?? []),
      ...(placed.warnings ?? []),
    ];
    const result: IPreparedResult = warnings.length === 0
      ? placed
      : { ...placed, warnings };
    if (result.success || result.value !== null) return result;
    return retain(result, base);
  }
  if (support.value === null) return { ...support, value: null };
  return retain(support, support.value);

  function retain(
    failure: IAutoMovieResult.IFailure<unknown, IAutoMovieMotionError>,
    base: IAutoMovieMotionHumanPreparedPart,
  ): IAutoMovieResult.IFailure<IAutoMovieMotionHumanPrepared | null, IAutoMovieMotionError> {
    const displayed: IPreparedResult = AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases: { end: phases.end, events: () => [] }, base, parts: [],
    });
    const warnings: IAutoMovieMotionError[] = [
      ...(failure.warnings ?? []),
      ...(displayed.warnings ?? []),
    ];
    return {
      ...failure,
      value: displayed.value,
      errors: displayed.success ? failure.errors : [...failure.errors, ...displayed.errors],
      ...(warnings.length === 0 ? {} : { warnings }),
    };
  }
}
