import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { normalize } from "../vectors/vector3";

/**
 * The rotation taking +x to a unit direction by the shortest arc.
 */
export function alongFitPhysicalWholeBodyTarget(
  direction: IAutoMovieVector3,
): IAutoMovieRigidTransform["rotation"] {
  const d: IAutoMovieVector3 = normalize(direction);
  if (d.x < -1 + 1e-12) return { x: 0, y: 0, z: 1, w: 0 };
  const onePlusX: number =
    d.x >= 0 ? 1 + d.x : (d.y * d.y + d.z * d.z) / (1 - d.x);
  const half: number = Math.sqrt(onePlusX / 2);
  const s: number = 1 / (2 * half);
  return { x: 0, y: -d.z * s, z: d.y * s, w: half };
}
