import { sub } from "./sub";
import { scale } from "./scale";
import { norm } from "./norm";

/*
 * Angle between two directions, accurate near 0 and pi.
 */
export function angle(a: readonly number[], b: readonly number[]): number {
  const u: number[] = scale(a, 1 / (norm(a) || 1));
  const v: number[] = scale(b, 1 / (norm(b) || 1));
  return (
    2 *
    Math.atan2(
      norm(sub(u, v)),
      norm(u.map((x: number, k: number): number => x + v[k]!)),
    )
  );
}
