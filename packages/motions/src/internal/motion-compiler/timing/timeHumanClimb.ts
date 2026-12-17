import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareBaseClimbCourse } from "../../action-preparation/prepareBaseClimbCourse";
import { readBaseClimbArrivals } from "../../climbing/readBaseClimbArrivals";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";

/** Time a climb by the course it plays, with a `move<n>` as each limb lands. */
export function timeHumanClimb(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IMeasureClimb,
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  const prepared: ReturnType<typeof prepareBaseClimbCourse> =
    prepareBaseClimbCourse(context, props, 0);
  if (!prepared.success) return { ...prepared, value: null };
  const { end, events } = prepared.value;
  return {
    ...prepared,
    value: {
      seconds: end,
      events: [
        ...events,
        ...readBaseClimbArrivals(prepared.value).map(
          (time: number, index: number): IAutoMovieMotionEvent => ({
            name: `move${index + 1}`,
            time,
          }),
        ),
      ],
      uses: [],
    },
  };
}
