import { limitSubdivisionRingDot } from "./limitSubdivisionRingDot";
import { limitSubdivisionRingUnit } from "./limitSubdivisionRingUnit";

/*
 * The unit vector along `normal`, flipped to the side of `turn`, or along `turn`
 * where `normal` vanishes.
 */
export function oriented(
  normal: number[],
  turn: readonly number[],
): number[] {
  return limitSubdivisionRingUnit(
    limitSubdivisionRingDot(normal, turn) < 0
      ? normal.map((x: number): number => -x)
      : normal,
    turn,
  );
}
