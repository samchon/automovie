import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";
import type { IHumanReachSpans } from "./IHumanReachSpans";
import type { IMotionInstants } from "./IMotionInstants";
import { settleMotionInstants } from "./settleMotionInstants";

/**
 * Time named instants as early as the spans between them allow.
 *
 * Limbs that share an instant meet it together, as two hands sent to unequal
 * distances do (Kelso, Southard and Goodman 1979, Science 203:1029).
 */
export function timeHumanInstants(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  opening: string,
  limbs: readonly IHumanReachSpans[],
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  const { times, cycle }: IMotionInstants = settleMotionInstants(
    opening,
    limbs.flatMap(({ spans }: IHumanReachSpans) => spans),
  );
  if (cycle !== undefined)
    return refuseHumanMotion({
      performer: context.subject,
      kind: "parameter",
      axis,
      value: cycle,
      reason: `"${cycle}" has to follow itself, so the stages have no order`,
      fix: "name the stages' instants in the order they happen",
    }, context.offset);
  return {
    success: true,
    value: {
      seconds: Math.max(...times.values()),
      events: [...times].map(
        ([name, time]: [string, number]): IAutoMovieMotionEvent => ({ name, time }),
      ),
      uses: limbs.flatMap(({ uses }: IHumanReachSpans) => uses),
    },
  };
}
