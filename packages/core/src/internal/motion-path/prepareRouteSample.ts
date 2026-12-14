import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionPath } from "../../motion/AutoMovieCoreMotionPath";
import { REVERSED } from "./REVERSED";
import { prepareRunOn } from "./prepareRunOn";

export function prepareRouteSample(
  plan: IAutoMovieMotionTrajectory.IPlan,
): (distance: number) => AutoMovieCoreMotionPath.ISample {
  const length: number = plan.length;
  function inside(distance: number): AutoMovieCoreMotionPath.ISample {
    const state: IAutoMovieMotionTrajectory.IState = plan.at(
      plan.when(distance),
    );
    const facing: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      state.placement.rotation,
      { x: 0, y: 0, z: 1 },
    );
    const tangent: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.scale(facing, state.reverse ? -1 : 1),
    );
    // Seen from above the path bends by `curvature` to the left, (z, -x) of its
    // plan direction. Along the grade the same bend is spread over a longer run
    // by the square of the pitch's cosine.
    const flat: number = Math.hypot(tangent.x, tangent.z);
    const bend: number = flat > 0 ? state.curvature * flat : 0;
    return {
      distance,
      point: { ...state.placement.translation },
      tangent,
      rotation: AutoMovieCoreQuaternion.normalize(
        state.reverse
          ? AutoMovieCoreQuaternion.multiply(
              state.placement.rotation,
              REVERSED,
            )
          : state.placement.rotation,
      ),
      curvature: { x: tangent.z * bend, y: 0, z: -tangent.x * bend },
    };
  }
  const first: AutoMovieCoreMotionPath.ISample = inside(0);
  const last: AutoMovieCoreMotionPath.ISample =
    length === 0 ? first : inside(length);
  const before: (distance: number) => AutoMovieCoreMotionPath.ISample =
    prepareRunOn(first);
  const after: (distance: number) => AutoMovieCoreMotionPath.ISample =
    prepareRunOn(last);
  return (distance: number): AutoMovieCoreMotionPath.ISample =>
    distance < 0
      ? before(distance)
      : distance > length
        ? after(distance)
        : inside(distance);
}
