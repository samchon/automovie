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
  /** The side beyond which the last crossing lay. The next one is mostly beyond it too. */
  let last: number = 0;
  const isInside = (corner: ILevelPoint): boolean => {
    const isBeyond = ({ x, z, most }: ILevelSide): boolean => !(x * corner.x + z * corner.z <= most + near);
    if (isBeyond(sides[last]!)) return false;
    const found: number = sides.findIndex(isBeyond);
    if (found >= 0) last = found;
    return found < 0;
  };
  return sides.flatMap((one, index) => sides.slice(index + 1).flatMap((other): readonly ILevelPoint[] => {
    const turn: number = one.x * other.z - one.z * other.x;
    if (Math.abs(turn) < ALONG) return [];
    const corner: ILevelPoint = {
      x: (one.most * other.z - other.most * one.z) / turn,
      z: (one.x * other.most - other.x * one.most) / turn,
    };
    return isInside(corner) ? [corner] : [];
  }));
}
