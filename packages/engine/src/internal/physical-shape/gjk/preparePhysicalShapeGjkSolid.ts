import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicsGjkTypes } from "../../../physics/AutoMovieEnginePhysicsGjkTypes";
import { multiply as multiplyQuaternion } from "../../rotation/quaternion/multiply";
import { rotateVector as rotateVectorQuaternion } from "../../rotation/quaternion/rotateVector";
import { readRotatedVector } from "../../rotation/readRotatedVector";
import { add as addVector3 } from "../../vectors/vector3/add";
import { readGjkCorePoints } from "./readGjkCorePoints";

/**
 * Prepare a shape as a support solid at its parent pose, in world metres.
 *
 * The core is a sphere's centre, a capsule's axis ends, a box's corners or a
 * hull's vertices, widened by the sphere's or capsule's radius.
 */
export function preparePhysicalShapeGjkSolid(
  shape: IAutoMoviePhysicalShape,
): (pose: IAutoMovieRigidTransform) => AutoMovieEnginePhysicsGjkTypes.ISolid {
  const own: IAutoMovieRigidTransform = {
    position: { ...shape.transform.position },
    rotation: { ...shape.transform.rotation },
  };
  // A sphere's one point is its centre, which no rotation moves.
  const core: readonly IAutoMovieVector3[] | undefined =
    shape.kind === "hull"
      ? shape.points.map((point) => ({ ...point }))
      : readGjkCorePoints(shape);
  const radius: number =
    shape.kind === "sphere" || shape.kind === "capsule" ? shape.radius : 0;
  return (pose) => {
    const centre: IAutoMovieVector3 = addVector3(
      pose.position,
      rotateVectorQuaternion(pose.rotation, own.position),
    );
    if (core === undefined) return { points: [centre], radius };
    const rotation: IAutoMovieQuaternion = multiplyQuaternion(
      pose.rotation,
      own.rotation,
    );
    // One record per placed vertex: the rotated offset is read into the sum
    // directly (`readRotatedVector`), with the same arithmetic as rotating it
    // and adding the centre.
    return {
      points: core.map((p) =>
        readRotatedVector(rotation, p, placedRecord, centre),
      ),
      radius,
    };
  };
}

/** Add a rotated offset to its centre. */
function placedRecord(
  x: number,
  y: number,
  z: number,
  centre: IAutoMovieVector3,
): IAutoMovieVector3 {
  return { x: centre.x + x, y: centre.y + y, z: centre.z + z };
}
