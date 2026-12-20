import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryPhysicalShapeOperations } from "../../operations/AutoMovieGeometryPhysicalShapeOperations";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type {
  IAutoMovieMotionFrameTargetSegment,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCompose } from "../entity-preparation/prepareCompose";

import { FACE_DIRECTIONS } from "./FACE_DIRECTIONS";
import type { ISegmentColliders } from "./ISegmentColliders";
import type { ISegmentFace } from "./ISegmentFace";

const castPhysicalShapeRay = AutoMovieGeometryPhysicalShapeOperations.castPhysicalShapeRay;
const inverse = AutoMovieGeometryQuaternion.inverse;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const quaternionFromBasis = AutoMovieGeometryMath.quaternionFromBasis;
const addScaled = AutoMovieGeometryVector3.addScaled;
const cross = AutoMovieGeometryVector3.cross;
const dot = AutoMovieGeometryVector3.dot;
const length = AutoMovieGeometryVector3.length;
const normalize = AutoMovieGeometryVector3.normalize;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

/*
 * Prepare to trace the station in link coordinates, then place its surface
 * frame.
 */
export function prepareReadSegmentFace(
  colliders: ISegmentColliders,
  ratio: number,
  face: IAutoMovieMotionFrameTargetSegment.Face,
): ISegmentFace {
  const outward: IAutoMovieVector3 = FACE_DIRECTIONS[face];
  const edge: IAutoMovieVector3 =
    face === "front" || face === "left" ? colliders.max : colliders.min;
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
    const station: IAutoMovieVector3 = scale(axis, ratio);
    const reach: number = dot(outward, subtract(edge, station));
    if (reach < 0) return undefined;
    const hit = castPhysicalShapeRay(
      colliders.read,
      addScaled(station, outward, reach),
      scale(outward, -1),
      reach,
    );
    if (
      hit === undefined ||
      dot(hit.normal, outward) <= 0
    )
      return undefined;
    const y: IAutoMovieVector3 = hit.normal;
    let along: IAutoMovieVector3 = addScaled(axis, y, -dot(axis, y));
    if (length(along) <= 1e-10) {
      const reference: IAutoMovieVector3 =
      Math.abs(y.y) < Math.abs(y.z)
        ? { x: 0, y: 1, z: 0 }
        : FACE_DIRECTIONS.front;
      along = addScaled(
      reference,
      y,
      -dot(reference, y),
    );
    }
    const z: IAutoMovieVector3 = normalize(along);
    return prepareCompose({
    position: hit.point,
    rotation: quaternionFromBasis(
      cross(y, z),
      y,
      z,
    ),
  })(frame);
  };
}
