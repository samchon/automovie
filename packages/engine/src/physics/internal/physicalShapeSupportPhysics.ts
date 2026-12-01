import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/*
 * A convex collider's support point: its world point farthest along a
 * direction, `s(d) = argmax_{p in S} p . d`, the mapping GJK and EPA query a
 * convex solid through (Gilbert, Johnson and Keerthi 1988; van den Bergen 2003,
 * "Collision Detection in Interactive 3D Environments", ch. 4).
 *
 * A sphere's is its centre plus its radius along the direction; a capsule's the
 * axis end farther along it plus the radius; a box's the corner whose signs
 * match the direction's in the box frame; a hull's the vertex of greatest dot
 * product. Zero directions follow the same sign and tie choices.
 * Parameter pose: The shape's parent pose, world metres.
 * Parameter shape: The shape.
 * Parameter direction: A world direction; its length is not used.
 * Returns: The support point, world metres.
 */
export function physicalShapeSupportPhysics(
  pose: IAutoMovieRigidTransform,
  shape: IAutoMoviePhysicalShape,
  direction: IAutoMovieVector3,
): IAutoMovieVector3 {
  return read(frame(pose, shape), shape, direction);
}

export namespace physicalShapeSupportPhysics {
  /*
   * Godot's MinkowskiDiff fixes both transforms before reading GJK/EPA
   * support. Jolt's GetSupportFunction likewise binds one collider.
   */
  export function prepare(
    pose: IAutoMovieRigidTransform,
    shape: IAutoMoviePhysicalShape,
  ): (direction: IAutoMovieVector3) => IAutoMovieVector3 {
    const placed: IFrame = frame(pose, shape);
    return (direction: IAutoMovieVector3): IAutoMovieVector3 =>
      read(placed, shape, direction);
  }
}

interface IFrame {
  rotation: IAutoMovieQuaternion;
  centre: IAutoMovieVector3;
  inverse: IAutoMovieQuaternion;
}

function frame(
  pose: IAutoMovieRigidTransform,
  shape: IAutoMoviePhysicalShape,
): IFrame {
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    pose.rotation,
    shape.transform.rotation,
  );
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    pose.position,
    AutoMovieEngineQuaternion.rotateVector(
      pose.rotation,
      shape.transform.position,
    ),
  );
  return {
    rotation,
    centre,
    inverse: AutoMovieEngineQuaternion.inverse(rotation),
  };
}

function read(
  placed: IFrame,
  shape: IAutoMoviePhysicalShape,
  direction: IAutoMovieVector3,
): IAutoMovieVector3 {
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    placed.inverse,
    direction,
  );
  let point: IAutoMovieVector3;
  if (shape.kind === "sphere" || shape.kind === "capsule") {
    const length: number = AutoMovieEngineVector3.length(local);
    const unit: IAutoMovieVector3 =
      length > 0
        ? { x: local.x / length, y: local.y / length, z: local.z / length }
        : { x: 0, y: 0, z: 0 };
    point =
      shape.kind === "sphere"
        ? AutoMovieEngineVector3.scale(unit, shape.radius)
        : {
            x: unit.x * shape.radius,
            y:
              (unit.y >= 0 ? shape.halfLength : -shape.halfLength) +
              unit.y * shape.radius,
            z: unit.z * shape.radius,
          };
  } else if (shape.kind === "box")
    point = {
      x: local.x >= 0 ? shape.halfExtents.x : -shape.halfExtents.x,
      y: local.y >= 0 ? shape.halfExtents.y : -shape.halfExtents.y,
      z: local.z >= 0 ? shape.halfExtents.z : -shape.halfExtents.z,
    };
  else if (shape.kind === "hull") {
    const points: readonly IAutoMovieVector3[] = shape.points;
    point = points[0]!;
    let best: number = AutoMovieEngineVector3.dot(point, local);
    for (let i: number = 1; i < points.length; ++i) {
      const candidate: IAutoMovieVector3 = points[i]!;
      const dot: number = AutoMovieEngineVector3.dot(candidate, local);
      if (dot > best) {
        best = dot;
        point = candidate;
      }
    }
  } else {
    shape satisfies never;
    throw new Error("Unknown physical shape kind");
  }
  return AutoMovieEngineVector3.add(
    placed.centre,
    AutoMovieEngineQuaternion.rotateVector(placed.rotation, point),
  );
}
