import type {
  IAutoMovieMotionFrameTargetSurfacePatch,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

export namespace motionFrameSurfacePatch {
  /* Translate a frame by an authored displacement within its tangent plane. */
  export function prepareMotionFrameSurfaceOffset(
    placement: IAutoMovieMotionFrameTargetSurfacePatch.IOffset,
  ): (frame: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
    const { up, out } = placement;
    if (up === 0 && out === 0) return (frame) => frame;
    return (frame) => {
      const normal: IAutoMovieVector3 = normalOf(frame);
      const raised: IAutoMovieVector3 = project(UP, normal);
      const tangent: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.length(raised) > 1e-6
          ? raised
          : project(FORWARD, normal),
      );
      return {
        position: AutoMovieEngineVector3.addScaled(
          AutoMovieEngineVector3.addScaled(frame.position, tangent, up),
          AutoMovieEngineVector3.cross(tangent, normal),
          out,
        ),
        rotation: frame.rotation,
      };
    };
  }

  /* Place a frame at the closest point in its tangent disc. */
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
        AutoMovieEngineVector3.subtract(toward, frame.position),
        normalOf(frame),
      );
      const length: number = AutoMovieEngineVector3.length(tangent);
      return {
        position: AutoMovieEngineVector3.addScaled(
          frame.position,
          tangent,
          length > radius ? radius / length : 1,
        ),
        rotation: frame.rotation,
      };
    };
  }
}

function normalOf(frame: IAutoMovieRigidTransform): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(frame.rotation, UP);
}

function project(
  vector: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.addScaled(
    vector,
    normal,
    -AutoMovieEngineVector3.dot(vector, normal),
  );
}
