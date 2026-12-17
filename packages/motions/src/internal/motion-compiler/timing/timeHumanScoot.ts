import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import { UNWEIGHT } from "../../foot-support/shift/UNWEIGHT";
import { slideSeconds } from "../../foot-support/shift/slideSeconds";
import { travel } from "../../foot-support/shift/travel";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";

/** Time a shift of `by` metres along a seat and the seat's two events. */
export function timeHumanScoot(
  context: IAutoMovieMotionHumanActionContext,
  by: number,
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  const admitted: ReturnType<typeof travel> = travel(
    context.body.measure.thigh,
    by,
  );
  if (!admitted.success) return admitted;
  const seconds: number = slideSeconds(admitted.value);
  return {
    success: true,
    value: {
      seconds,
      events: [
        { name: "seatOff", time: UNWEIGHT * seconds },
        { name: "seatContact", time: (1 - UNWEIGHT) * seconds },
      ],
      uses: [],
    },
  };
}
