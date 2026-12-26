import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftComposition } from "./ILoftComposition";

/** A saved leaf list covers a new ball only while its center stays within the margin. */
export function containsLoftReach(
  middle: NonNullable<ILoftComposition.IPart["middle"]>,
  x: number,
  y: number,
  z: number,
  margin: number,
): boolean {
  const dx: number = x - middle.x;
  const dy: number = y - middle.y;
  const dz: number = z - middle.z;
  if (margin === 0) return dx === 0 && dy === 0 && dz === 0;
  const square: number = margin * margin;
  return square < MINIMUM_NORMAL_BINARY64 || square === Infinity
    ? hypotBinary64(dx, dy, dz) <= margin
    : dx * dx + dy * dy + dz * dz <= square;
}
