import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  AutoMovieEnginePhysicsGjkTypes,
} from "../../physics/AutoMovieEnginePhysicsGjkTypes";
import { add } from "../vectors/vector3";
import { inverse as inverseQuaternion } from "../rotation/quaternion";
import { multiply } from "../rotation/quaternion";
import { rotateVector } from "../rotation/quaternion";

export function preparePhysicalShapeGjkSupport(
  shape: IAutoMoviePhysicalShape,
): (
  pose: IAutoMovieRigidTransform,
) => AutoMovieEnginePhysicsGjkTypes.Support {
  const radius: number =
    shape.kind === "sphere" || shape.kind === "capsule" ? shape.radius : 0;
  const own: IAutoMovieRigidTransform = {
    position: { ...shape.transform.position },
    rotation: { ...shape.transform.rotation },
  };
  function core(): (d: IAutoMovieVector3) => IAutoMovieVector3 {
    if (shape.kind === "sphere") return () => ({ x: 0, y: 0, z: 0 });
    if (shape.kind === "capsule") {
      const halfLength: number = shape.halfLength;
      return (d) => ({
        x: 0,
        y: d.y >= 0 ? halfLength : -halfLength,
        z: 0,
      });
    }
    if (shape.kind === "box") {
      const h: IAutoMovieVector3 = { ...shape.halfExtents };
      return (d) => ({
        x: d.x >= 0 ? h.x : -h.x,
        y: d.y >= 0 ? h.y : -h.y,
        z: d.z >= 0 ? h.z : -h.z,
      });
    }
    const points: readonly IAutoMovieVector3[] = shape.points.map(
      (point) => ({
        ...point,
      }),
    );
    return (d) => {
      let best: IAutoMovieVector3 = points[0]!;
      let most: number = -Infinity;
      for (const p of points) {
        const dot: number = p.x * d.x + p.y * d.y + p.z * d.z;
        if (dot > most) {
          most = dot;
          best = p;
        }
      }
      return best;
    };
  }
  const read: (d: IAutoMovieVector3) => IAutoMovieVector3 = core();
  return (
    pose: IAutoMovieRigidTransform,
  ): AutoMovieEnginePhysicsGjkTypes.Support => {
    const rotation: IAutoMovieQuaternion = multiply(
      pose.rotation,
      own.rotation,
    );
    const inverse: IAutoMovieQuaternion =
      inverseQuaternion(rotation);
    const centre: IAutoMovieVector3 = add(
      pose.position,
      rotateVector(pose.rotation, own.position),
    );
    return (direction: IAutoMovieVector3): IAutoMovieVector3 => {
      const d: IAutoMovieVector3 = rotateVector(
        inverse,
        direction,
      );
      const local: IAutoMovieVector3 = read(d);
      const length: number = Math.hypot(d.x, d.y, d.z);
      const widened: IAutoMovieVector3 =
        radius > 0 && length > 0
          ? {
              x: local.x + (d.x / length) * radius,
              y: local.y + (d.y / length) * radius,
              z: local.z + (d.z / length) * radius,
            }
          : local;
      return add(
        centre,
        rotateVector(rotation, widened),
      );
    };
  };
}
