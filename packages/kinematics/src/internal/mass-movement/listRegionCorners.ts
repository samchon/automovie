import type { ILevelPoint } from "./ILevelPoint";
import type { ILevelSide } from "./ILevelSide";

/**
 * Find where two sides of a region meet.
 *
 * @param near Rounding of a place, metres.
 * @param cyclic Continue around private numeric sides from the last failed side.
 * @param firstOnly Stop once a common corner of the private sides is known.
 */
export function listRegionCorners(
  sides: readonly ILevelSide[],
  near: number,
  cyclic: boolean = false,
  firstOnly: boolean = false,
): readonly ILevelPoint[] {
  /** The side beyond which the last crossing lay. The next one is mostly beyond it too. */
  let last: number = 0;
  const fits = (
    { x: nx, z: nz, most }: ILevelSide,
    x: number,
    z: number,
  ): boolean => nx * x + nz * z <= most + near;
  const isInside = (x: number, z: number): boolean => {
    if (!fits(sides[last]!, x, z)) return false;
    if (cyclic) {
      let i: number = last;
      while (true) {
        if (++i === sides.length) i = 0;
        if (i === last) return true;
        if (fits(sides[i]!, x, z)) continue;
        last = i;
        return false;
      }
    }
    for (let i = 0; i < sides.length; ++i) {
      if (i === last || fits(sides[i]!, x, z)) continue;
      last = i;
      return false;
    }
    return true;
  };
  const corners: ILevelPoint[] = [];
  const intersect = (one: ILevelSide, other: ILevelSide): void => {
    const turn: number = one.x * other.z - one.z * other.x;
    if (Math.abs(turn) < ALONG) return;
    const x: number = (one.most * other.z - other.most * one.z) / turn;
    const z: number = (one.x * other.most - other.x * one.most) / turn;
    if (isInside(x, z)) corners.push({ x, z });
  };
  if (cyclic) {
    for (let i = 0; i < sides.length; ++i)
      for (let j = i + 1; j < sides.length; ++j) {
        intersect(sides[i]!, sides[j]!);
        if (firstOnly && corners.length) return corners;
      }
  } else
    sides.forEach((one, index) =>
      sides.slice(index + 1).forEach((other) => intersect(one, other)),
    );
  return corners;
}

/** Sine of the angle below which two sides run along each other. */
const ALONG: number = 1e-9;
