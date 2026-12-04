import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import type { AutoMovieEnginePhysicsGjkTypes } from "../../../physics/AutoMovieEnginePhysicsGjkTypes";
import { readRotatedVector } from "../../rotation/readRotatedVector";
import { readGjkCorePoints } from "./readGjkCorePoints";

/*
 * A placed shape as a solid: a sphere's centre, a capsule's axis ends, a
 * box's corners or a hull's vertices in the world, widened by the sphere's or
 * the capsule's radius.
 * Parameter shape: The shape.
 * Returns: The solid at its parent pose, world metres.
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
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      pose.position,
      AutoMovieEngineQuaternion.rotateVector(pose.rotation, own.position),
    );
    if (core === undefined) return { points: [centre], radius };
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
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

/*
 * A rotated offset added to its centre.
 */
function placedRecord(
  x: number,
  y: number,
  z: number,
  centre: IAutoMovieVector3,
): IAutoMovieVector3 {
  return { x: centre.x + x, y: centre.y + y, z: centre.z + z };
}
