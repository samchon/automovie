import type { IAutoMovieTransform } from "@automovie/interface";

/**
 * Rigid maps cannot ignore scale or a non-unit rotation.
 */
export function rigidQuadrupedRigDelta(frame: IAutoMovieTransform, id: string): void {
  for (const axis of ["x", "y", "z"] as const)
    if (frame.scale[axis] !== 1)
      throw new RangeError(`Quadruped ${id} requires a unit-scale frame`);
  const q: IAutoMovieTransform["rotation"] = frame.rotation;
  const length: number = Math.hypot(q.x, q.y, q.z, q.w);
  if (Math.abs(length - 1) > 64 * Number.EPSILON)
    throw new RangeError(`Quadruped ${id} requires a unit rotation`);
}
