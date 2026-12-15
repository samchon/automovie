import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../../math/algebra/AutoMovieCoreVector3";
import { normalOf } from "./normalOf";
import { project } from "./project";

/** Place a frame at the closest point in its tangent disc. */
export function prepareMotionFrameSurfaceNearest(
  radius: number,
): (
  frame: IAutoMovieRigidTransform,
  toward: IAutoMovieVector3,
) => IAutoMovieRigidTransform {
  if (radius < 0)
    throw new RangeError("surfacePatch.placement.radius must be nonnegative");
  return (frame, toward) => {
    const tangent: IAutoMovieVector3 = project(
      AutoMovieCoreVector3.subtract(toward, frame.position),
      normalOf(frame),
    );
    const length: number = AutoMovieCoreVector3.length(tangent);
    return {
      position: AutoMovieCoreVector3.addScaled(
        frame.position,
        tangent,
        length > radius ? radius / length : 1,
      ),
      rotation: frame.rotation,
    };
  };
}
