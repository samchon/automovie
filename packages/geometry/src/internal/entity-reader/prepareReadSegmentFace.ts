import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { AutoMovieGeometryPhysicalShapeRay } from "../../physics/collision/AutoMovieGeometryPhysicalShapeRay";
import type {
  IAutoMovieMotionFrameTargetSegment,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCompose } from "../entity-preparation/prepareCompose";

import { FACE_DIRECTIONS } from "./FACE_DIRECTIONS";
import type { ISegmentFace } from "./ISegmentFace";

const inverse = AutoMovieGeometryQuaternion.inverse;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const quaternionFromBasis = AutoMovieGeometryMath.quaternionFromBasis;
const addScaled = AutoMovieGeometryVector3.addScaled;
const cross = AutoMovieGeometryVector3.cross;
const dot = AutoMovieGeometryVector3.dot;
const length = AutoMovieGeometryVector3.length;
const normalize = AutoMovieGeometryVector3.normalize;
const scale = AutoMovieGeometryVector3.scale;

/*
 * An axis whose part along the surface is a smaller share of it than this keeps
 * fewer than half of its digits there, so it gives the surface no direction.
 */
const TANGENT_SHARE: number = Math.sqrt(Number.EPSILON);

/*
 * Prepare to read the surface beside a station of the axis in link coordinates,
 * then place its frame. The frame tells nothing about shapes of the link that have no
 * surface and were left out. `without` of the prepared surface names them.
 */
export function prepareReadSegmentFace(
  surface: AutoMovieGeometryPhysicalShapeRay.ISurface,
  ratio: number,
  face: IAutoMovieMotionFrameTargetSegment.Face,
): ISegmentFace {
  const outward: IAutoMovieVector3 = FACE_DIRECTIONS[face];
  return (
    frame: IAutoMovieRigidTransform,
    worldAxis: IAutoMovieVector3,
  ): IAutoMovieRigidTransform | undefined => {
    // GodotPhysicsDirectSpaceState3D::intersect_ray also finds the hit in the
    // collider's local coordinates before returning a world point and normal.
    const axis: IAutoMovieVector3 = rotateVector(
      inverse(frame.rotation),
      worldAxis,
    );
    const hit: AutoMovieGeometryPhysicalShapeRay.ISurfacePoint | undefined =
      surface.read(scale(axis, ratio), outward);
    if (hit === undefined) return undefined;
    const y: IAutoMovieVector3 = hit.normal;
    let along: IAutoMovieVector3 = addScaled(axis, y, -dot(axis, y));
    if (length(along) <= TANGENT_SHARE * length(axis)) {
      const reference: IAutoMovieVector3 =
        Math.abs(y.y) < Math.abs(y.z)
          ? { x: 0, y: 1, z: 0 }
          : FACE_DIRECTIONS.front;
      along = addScaled(reference, y, -dot(reference, y));
    }
    const z: IAutoMovieVector3 = normalize(along);
    return prepareCompose({
      position: hit.point,
      rotation: quaternionFromBasis(cross(y, z), y, z),
    })(frame);
  };
}
