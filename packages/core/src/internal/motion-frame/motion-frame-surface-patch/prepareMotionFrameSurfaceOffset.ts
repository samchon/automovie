import type {
  IAutoMovieMotionFrameTargetSurfacePatch,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../../math/algebra/AutoMovieCoreVector3";
import { UP } from "../../vectors/vector3/UP";
import { FORWARD } from "./FORWARD";
import { normalOf } from "./normalOf";
import { project } from "./project";

/** Translate a frame by an authored displacement within its tangent plane. */
export function prepareMotionFrameSurfaceOffset(
  placement: IAutoMovieMotionFrameTargetSurfacePatch.IOffset,
): (frame: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
  const { up, out } = placement;
  if (up === 0 && out === 0) return (frame) => frame;
  return (frame) => {
    const normal: IAutoMovieVector3 = normalOf(frame);
    const raised: IAutoMovieVector3 = project(UP, normal);
    const tangent: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.length(raised) > 1e-6
        ? raised
        : project(FORWARD, normal),
    );
    return {
      position: AutoMovieCoreVector3.addScaled(
        AutoMovieCoreVector3.addScaled(frame.position, tangent, up),
        AutoMovieCoreVector3.cross(tangent, normal),
        out,
      ),
      rotation: frame.rotation,
    };
  };
}
