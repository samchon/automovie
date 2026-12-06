import type { IAutoMoviePhysicalShape, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import { add as addVector3 } from "../vectors/vector3/add";
import { scale as scaleVector3 } from "../vectors/vector3/scale";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";

/** Enclose the shape in its own frame for the broad-phase bound. */
export function encloseXpbdColliderGeometry(shape: IAutoMoviePhysicalShape): AutoMovieEngineXpbdCollider.IBox {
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
    centre: scaleVector3(
      addVector3(min, max),
      0.5,
    ),
    half: scaleVector3(
      subtractVector3(max, min),
      0.5,
    ),
  };
}
