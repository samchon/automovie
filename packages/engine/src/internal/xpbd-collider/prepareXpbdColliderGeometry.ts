import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import { preparePlaceShapeSupport } from "../physical-shape/support/preparePlaceShapeSupport";
import { prepareReadShapeSupport } from "../physical-shape/support/prepareReadShapeSupport";

/** Capture the shape data shared by the collider's bounds and support reads. */
export function prepareXpbdColliderGeometry(
  shape: IAutoMoviePhysicalShape,
): IPreparedXpbdColliderGeometry {
  const box: AutoMovieEngineXpbdCollider.IBox = enclose(shape);
  const place: ReturnType<typeof preparePlaceShapeSupport> =
    preparePlaceShapeSupport(shape);
  const read: ReturnType<typeof prepareReadShapeSupport> =
    prepareReadShapeSupport(shape);
  return {
    box,
    support: (pose: IAutoMovieRigidTransform) => read(place(pose)),
  };
}

interface IPreparedXpbdColliderGeometry {
  readonly box: AutoMovieEngineXpbdCollider.IBox;
  readonly support: (
    pose: IAutoMovieRigidTransform,
  ) => (direction: IAutoMovieVector3) => IAutoMovieVector3;
}

/** Enclose the shape in its own frame for the broad-phase bound. */
function enclose(shape: IAutoMoviePhysicalShape): AutoMovieEngineXpbdCollider.IBox {
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  if (shape.kind === "sphere")
    return {
      centre: origin,
      half: { x: shape.radius, y: shape.radius, z: shape.radius },
    };
  if (shape.kind === "capsule")
    return {
      centre: origin,
      half: {
        x: shape.radius,
        y: shape.halfLength + shape.radius,
        z: shape.radius,
      },
    };
  if (shape.kind === "box")
    return { centre: origin, half: { ...shape.halfExtents } };
  const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const p of shape.points) {
    min.x = Math.min(min.x, p.x);
    min.y = Math.min(min.y, p.y);
    min.z = Math.min(min.z, p.z);
    max.x = Math.max(max.x, p.x);
    max.y = Math.max(max.y, p.y);
    max.z = Math.max(max.z, p.z);
  }
  return {
    centre: AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(min, max),
      0.5,
    ),
    half: AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(max, min),
      0.5,
    ),
  };
}
