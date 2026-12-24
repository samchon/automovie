import { orient3dFilter } from "../binary64/orient3dFilter";

/**
 * The side of a triangle's plane on which a point lies, as six times a signed
 * volume, or zero when plain arithmetic leaves the side open.
 */
export function settledSide(
  triangle: readonly (readonly number[])[],
  point: readonly number[],
): number {
  return orient3dFilter(triangle[0]!, triangle[1]!, triangle[2]!, point);
}
