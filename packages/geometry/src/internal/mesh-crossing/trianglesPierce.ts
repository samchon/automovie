import { segmentPiercesTriangle } from "./segmentPiercesTriangle";
import { touchesTriangleCorner } from "./touchesTriangleCorner";

/**
 * Whether any edge of either triangle strictly pierces the other.
 */
export function trianglesPierce(
  first: number[][],
  second: number[][],
  tolerance: number,
  acceptPoint?: (point: readonly number[]) => boolean,
): boolean {
  for (let e: number = 0; e < 3; ++e) {
    const from: number = e;
    const to: number = e === 2 ? 0 : e + 1;
    const fFrom: number[] = first[from]!;
    const fTo: number[] = first[to]!;
    if (
      !touchesTriangleCorner(fFrom, second) &&
      !touchesTriangleCorner(fTo, second) &&
      segmentPiercesTriangle(fFrom, fTo, second, tolerance, acceptPoint)
    )
      return true;
    const sFrom: number[] = second[from]!;
    const sTo: number[] = second[to]!;
    if (
      !touchesTriangleCorner(sFrom, first) &&
      !touchesTriangleCorner(sTo, first) &&
      segmentPiercesTriangle(sFrom, sTo, first, tolerance, acceptPoint)
    )
      return true;
  }
  return false;
}
