import { TRIANGLE_EDGES } from "./TRIANGLE_EDGES";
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
  for (const [from, to] of TRIANGLE_EDGES) {
    if (
      !touchesTriangleCorner(first[from]!, second) &&
      !touchesTriangleCorner(first[to]!, second) &&
      segmentPiercesTriangle(first[from]!, first[to]!, second, tolerance, acceptPoint)
    )
      return true;
    if (
      !touchesTriangleCorner(second[from]!, first) &&
      !touchesTriangleCorner(second[to]!, first) &&
      segmentPiercesTriangle(second[from]!, second[to]!, first, tolerance, acceptPoint)
    )
      return true;
  }
  return false;
}
