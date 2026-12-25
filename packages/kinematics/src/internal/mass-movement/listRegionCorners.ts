import type { ILevelPoint } from "./ILevelPoint";
import type { ILevelSide } from "./ILevelSide";

/** Sine of the angle below which two sides run along each other. */
const ALONG: number = 1e-9;

/**
 * Find where two sides of a region meet.
 *
 * @param near Rounding of a place, metres.
 */
export function listRegionCorners(
  sides: readonly ILevelSide[],
  near: number,
): readonly ILevelPoint[] {
  return sides.flatMap((one, index) => sides.slice(index + 1).flatMap((other): readonly ILevelPoint[] => {
    const turn: number = one.x * other.z - one.z * other.x;
    if (Math.abs(turn) < ALONG) return [];
    const corner: ILevelPoint = {
      x: (one.most * other.z - other.most * one.z) / turn,
      z: (one.x * other.most - other.x * one.most) / turn,
    };
    return sides.every(({ x, z, most }) => x * corner.x + z * corner.z <= most + near)
      ? [corner]
      : [];
  }));
}
