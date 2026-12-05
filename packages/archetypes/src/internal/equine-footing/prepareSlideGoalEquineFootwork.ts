import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IQuadrupedRidePoseGoal } from "../quadruped-placement/IQuadrupedRidePoseGoal";

import type { IEquineFootworkSlide } from "./IEquineFootworkSlide";

/**
 * Blend a hind hoof into an explicitly moving floor contact and retain it
 * through the stop.
 * Parameter slide: Admitted sliding window, if supplied.
 * Parameter neutral: The neutral terminal point in model metres.
 * Returns: Reader of the film second for the current pose and the current
 * gait's candidate foot goal: the foot goal, with the two stance channels
 * blended only inside the authored slide.
 */
export function prepareSlideGoalEquineFootwork(
  slide: IEquineFootworkSlide | undefined,
  neutral: IAutoMovieVector3,
): (t: number, goal: IQuadrupedRidePoseGoal) => IQuadrupedRidePoseGoal {
  const { profile }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (
    t: number,
    goal: IQuadrupedRidePoseGoal,
  ): IQuadrupedRidePoseGoal => {
    if (slide === undefined || t <= slide.from) return goal;
    const amount: number =
      t >= slide.contact
        ? 1
        : profile((t - slide.from) / (slide.contact - slide.from)).s;
    return {
      ...goal,
      ...(goal.x === undefined
        ? {}
        : { x: goal.x + (neutral.x - goal.x) * amount }),
      ...(goal.orientation === undefined
        ? {}
        : {
            orientation: AutoMovieEngineQuaternion.prepareSlerp(
              goal.orientation,
              { x: 0, y: 0, z: 0, w: 1 },
            )(amount),
          }),
      z: goal.z + (neutral.z + slide.advance - goal.z) * amount,
      lift: (1 - amount) * goal.lift,
      fold: (1 - amount) * goal.fold,
    };
  };
}
