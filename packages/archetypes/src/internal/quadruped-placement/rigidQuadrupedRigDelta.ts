import type { IAutoMovieTransform } from "@automovie/interface";

/**
 * Rigid maps cannot ignore scale or a non-unit rotation.
 */
export function rigidQuadrupedRigDelta(
  frame: IAutoMovieTransform,
  id: string,
): void {
  const s: IAutoMovieTransform["scale"] = frame.scale;
  if (s.x !== 1 || s.y !== 1 || s.z !== 1)
    throw new RangeError(`Quadruped ${id} requires a unit-scale frame`);
  const q: IAutoMovieTransform["rotation"] = frame.rotation;
  const sq: number = q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w;
  const length: number =
    sq > 0 && Number.isFinite(sq)
      ? Math.sqrt(sq)
      : Math.hypot(q.x, q.y, q.z, q.w);
  if (!(Math.abs(length - 1) <= 64 * Number.EPSILON))
    throw new RangeError(`Quadruped ${id} requires a unit rotation`);
}
