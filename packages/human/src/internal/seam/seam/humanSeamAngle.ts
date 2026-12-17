import { humanSeamNorm } from "./humanSeamNorm";
import { humanSeamScale } from "./humanSeamScale";
import { humanSeamSub } from "./humanSeamSub";

/**
 * Angle between two directions, accurate near 0 and pi.
 */
export function humanSeamAngle(
  a: readonly number[],
  b: readonly number[],
): number {
  const u: number[] = humanSeamScale(a, 1 / (humanSeamNorm(a) || 1));
  const v: number[] = humanSeamScale(b, 1 / (humanSeamNorm(b) || 1));
  return (
    2 *
    Math.atan2(
      humanSeamNorm(humanSeamSub(u, v)),
      humanSeamNorm(u.map((x: number, k: number): number => x + v[k]!)),
    )
  );
}
