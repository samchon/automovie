import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanReach,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanOperationTiming } from "./IHumanOperationTiming";
import type { IHumanReachSpans } from "./IHumanReachSpans";
import { measureHumanReachSpans } from "./measureHumanReachSpans";
import { timeHumanInstants } from "./timeHumanInstants";

/** Time one or more limbs through their stages on the instants they share. */
export function timeHumanReach(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  limbs: readonly {
    limb: IAutoMovieMotionHumanReach.Limb;
    axis: string;
    props: Parameters<typeof measureHumanReachSpans>[4];
  }[],
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  const warnings: IAutoMovieMotionError[] = [];
  const measured: IHumanReachSpans[] = [];
  for (const { limb, axis: at, props } of limbs) {
    const spans: ReturnType<typeof measureHumanReachSpans> =
      measureHumanReachSpans(context, at, "start", limb, props);
    warnings.push(...(spans.warnings ?? []));
    if (!spans.success) return { ...spans, ...noted() };
    measured.push(spans.value);
  }
  return { ...timeHumanInstants(context, axis, "start", measured), ...noted() };

  function noted(): { warnings?: IAutoMovieMotionError[] } {
    return warnings.length === 0 ? {} : { warnings };
  }
}
