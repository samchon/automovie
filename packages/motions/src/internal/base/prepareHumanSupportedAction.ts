import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";

/** Build dependent action parts only after support is admitted. */
export function prepareHumanSupportedAction(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<string>,
  support: IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedPart | null>,
  prepare: (base: IAutoMovieMotionHumanPreparedPart) =>
    IAutoMovieMotionHumanPrepared |
    IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  if (support.success) {
    const placed = prepare(support.value);
    if (!("success" in placed)) return { ...support, value: placed };
    const warnings = [...(support.warnings ?? []), ...(placed.warnings ?? [])];
    const result = warnings.length === 0 ? placed : { ...placed, warnings };
    if (result.success || result.value !== null) return result;
    return retain(result, support.value);
  }
  if (support.value === null) return { ...support, value: null };
  return retain(support, support.value);

  function retain(
    failure: IAutoMovieResult.IFailure<unknown, IAutoMovieMotionError>,
    base: IAutoMovieMotionHumanPreparedPart,
  ): IAutoMovieResult.IFailure<IAutoMovieMotionHumanPrepared | null, IAutoMovieMotionError> {
    const displayed = AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases: { end: phases.end, events: () => [] }, base, parts: [],
    });
    const warnings = [...(failure.warnings ?? []), ...(displayed.warnings ?? [])];
    return {
      ...failure,
      value: displayed.value,
      errors: displayed.success ? failure.errors : [...failure.errors, ...displayed.errors],
      ...(warnings.length === 0 ? {} : { warnings }),
    };
  }
}
