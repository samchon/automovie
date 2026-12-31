import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import type { ISeparation } from "./ISeparation";
import type { ISeparationCore } from "./ISeparationCore";
import { roundSeparationCoordinate } from "./roundSeparationCoordinate";
import { sphereSeparationGrid } from "./sphereSeparationGrid";

const ZERO = new Float64Array(3);

/** A translated shape or mesh whose supports are still in its local frame. */
type Frame = Pick<ISeparationCore, "origin" | "centre" | "translationError"> & {
  readonly local?: ISeparationCore | boolean;
};

/**
 * Put both support searches in the world axes about A's origin. Form the
 * displacement before rounding either placed origin. Restore the two
 * witnesses independently so the smaller coordinate survives cancellation.
 */
export function rebaseSeparation(
  a: Frame,
  first: Float64Array,
  atA: number,
  b: Frame,
  second: Float64Array,
  atB: number,
  placed: Float64Array,
): (out: Pick<ISeparation, "pointA" | "pointB" | "midpoint">) => void {
  const { grid, scale } = sphereSeparationGrid(
    first, atA, second, atB,
    a.local ? a.origin ?? a.centre : ZERO, 0,
    b.local ? b.origin ?? b.centre : ZERO, 0,
    0, 0, false, undefined, undefined, undefined, a.translationError, b.translationError,
  );
  for (let k = 0; k < 3; ++k) {
    placed[k] = 0;
    placed[7 + k] = roundSeparationCoordinate(grid[6 + k]! - grid[3 + k]!, scale);
  }
  for (let k = 3; k < 7; ++k) {
    placed[k] = first[atA + k]!;
    placed[7 + k] = second[atB + k]!;
  }
  return ({ pointA, pointB, midpoint }) => {
    if (midpoint) {
      midpoint.x = restore(midpoint.x, grid[3]!);
      midpoint.y = restore(midpoint.y, grid[4]!);
      midpoint.z = restore(midpoint.z, grid[5]!);
    }
    pointA.x = restore(pointA.x, grid[3]!);
    pointA.y = restore(pointA.y, grid[4]!);
    pointA.z = restore(pointA.z, grid[5]!);
    pointB.x = restore(pointB.x, grid[3]!);
    pointB.y = restore(pointB.y, grid[4]!);
    pointB.z = restore(pointB.z, grid[5]!);
  };

  function restore(value: number, origin: bigint): number {
    if (origin === 0n) return value;
    const { significand, exponent } = decomposeFiniteBinary64(value);
    const unit = Math.min(scale, exponent);
    return roundSeparationCoordinate((origin << BigInt(scale - unit)) + (significand << BigInt(exponent - unit)), unit);
  }
}

