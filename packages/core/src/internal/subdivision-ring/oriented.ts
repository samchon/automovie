import { limitSubdivisionRingDot } from "./limitSubdivisionRingDot";
import { limitSubdivisionRingUnit } from "./limitSubdivisionRingUnit";

/*
 * The unit vector along `normal`, flipped to the side of `turn`.
 */
export function oriented(
  normal: number[],
  turn: readonly number[],
  vertex: number,
): number[] {
  return limitSubdivisionRingUnit(
    limitSubdivisionRingDot(normal, turn) < 0
      ? normal.map((x: number): number => -x)
      : normal,
    vertex,
  );
}
