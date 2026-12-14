import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeTrebuchet } from "../../siege/AutoMovieArchetypeTrebuchet";
import { canonicalizeZero } from "./canonicalizeZero";

/**
 * Compute the closed-form axis-aligned bounding box of a trebuchet's rest parts.
 *
 * Evaluates every primitive part directly from its rest transform and shape
 * extents without throwing.
 *
 * @param engine The trebuchet archetype at rest.
 * @returns Canonicalized rest minimum, maximum and size vectors in metres.
 */
export function readTrebuchetRestBounds(
  engine: AutoMovieArchetype<
    AutoMovieArchetypeTrebuchet.Affordance,
    AutoMovieArchetypeTrebuchet.Dimension
  >,
): AutoMovieArchetypeTrebuchet.IBounds {
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;

  for (const part of engine.parts as readonly IAutoMovieModelPart[]) {
    if (part.geometry.type !== "primitive" || part.transform === null) continue;
    const { translation, rotation, scale } = part.transform;
    const shape = part.geometry.shape;
    let hx: number = 0;
    let hy: number = 0;
    let hz: number = 0;
    if (shape.type === "box") {
      hx = (shape.width * scale.x) / 2;
      hy = (shape.height * scale.y) / 2;
      hz = (shape.depth * scale.z) / 2;
    } else if (shape.type === "cylinder") {
      hx = shape.radius * scale.x;
      hy = (shape.height * scale.y) / 2;
      hz = shape.radius * scale.z;
    } else if (shape.type === "sphere") {
      hx = shape.radius * scale.x;
      hy = shape.radius * scale.y;
      hz = shape.radius * scale.z;
    } else if (shape.type === "capsule") {
      hx = shape.radius * scale.x;
      hy = (shape.height * scale.y) / 2 + shape.radius * scale.y;
      hz = shape.radius * scale.z;
    } else {
      continue;
    }

    const ax: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      { x: hx, y: 0, z: 0 },
    );
    const ay: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      { x: 0, y: hy, z: 0 },
    );
    const az: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      { x: 0, y: 0, z: hz },
    );
    const ex: number = Math.abs(ax.x) + Math.abs(ay.x) + Math.abs(az.x);
    const ey: number = Math.abs(ax.y) + Math.abs(ay.y) + Math.abs(az.y);
    const ez: number = Math.abs(ax.z) + Math.abs(ay.z) + Math.abs(az.z);

    minX = Math.min(minX, translation.x - ex);
    minY = Math.min(minY, translation.y - ey);
    minZ = Math.min(minZ, translation.z - ez);
    maxX = Math.max(maxX, translation.x + ex);
    maxY = Math.max(maxY, translation.y + ey);
    maxZ = Math.max(maxZ, translation.z + ez);
  }

  const min: IAutoMovieVector3 = {
    x: canonicalizeZero(minX),
    y: canonicalizeZero(minY),
    z: canonicalizeZero(minZ),
  };
  const max: IAutoMovieVector3 = {
    x: canonicalizeZero(maxX),
    y: canonicalizeZero(maxY),
    z: canonicalizeZero(maxZ),
  };
  const size: IAutoMovieVector3 = {
    x: canonicalizeZero(max.x - min.x),
    y: canonicalizeZero(max.y - min.y),
    z: canonicalizeZero(max.z - min.z),
  };
  return { min, max, size };
}
