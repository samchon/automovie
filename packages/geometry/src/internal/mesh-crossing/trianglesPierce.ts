import { segmentPiercesTriangle } from "./segmentPiercesTriangle";
import { settledSide } from "./settledSide";

/**
 * Whether any edge of either triangle strictly pierces the other.
 *
 * Each corner's side of the other plane is read once and shared by the two
 * edges that meet there. A triangle wholly on one side of the other's plane has
 * no edge through it, which decides most pairs after three signs.
 */
export function trianglesPierce(
  first: readonly (readonly number[])[],
  second: readonly (readonly number[])[],
  tolerance: number,
  acceptPoint?: (point: readonly number[]) => boolean,
): boolean {
  const f0: number = settledSide(second, first[0]!);
  const f1: number = settledSide(second, first[1]!);
  const f2: number = settledSide(second, first[2]!);
  if ((f0 > 0 && f1 > 0 && f2 > 0) || (f0 < 0 && f1 < 0 && f2 < 0))
    return false;
  const s0: number = settledSide(first, second[0]!);
  const s1: number = settledSide(first, second[1]!);
  const s2: number = settledSide(first, second[2]!);
  if ((s0 > 0 && s1 > 0 && s2 > 0) || (s0 < 0 && s1 < 0 && s2 < 0))
    return false;
  return (
    segmentPiercesTriangle(first[0]!, first[1]!, second, tolerance, acceptPoint, f0, f1) ||
    segmentPiercesTriangle(second[0]!, second[1]!, first, tolerance, acceptPoint, s0, s1) ||
    segmentPiercesTriangle(first[1]!, first[2]!, second, tolerance, acceptPoint, f1, f2) ||
    segmentPiercesTriangle(second[1]!, second[2]!, first, tolerance, acceptPoint, s1, s2) ||
    segmentPiercesTriangle(first[2]!, first[0]!, second, tolerance, acceptPoint, f2, f0) ||
    segmentPiercesTriangle(second[2]!, second[0]!, first, tolerance, acceptPoint, s2, s0)
  );
}
