import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Bound points that are turned by the rows of a rotation matrix and moved to a centre.
 *
 * @param coords Three coordinates per point.
 * @param take Receives each turned offset in order as its own vector, after its extremes were read.
 *   It may ask the same reader again, since the matrix is read once before the first point.
 */
export function boundTurnedPoints(
  coords: Float64Array,
  matrix: Float64Array,
  cx: number,
  cy: number,
  cz: number,
  take?: (point: IAutoMovieVector3) => void,
): IAutoMoviePhysicalShapeBounds.IResult {
  const m00: number = matrix[0]!;
  const m01: number = matrix[1]!;
  const m02: number = matrix[2]!;
  const m10: number = matrix[3]!;
  const m11: number = matrix[4]!;
  const m12: number = matrix[5]!;
  const m20: number = matrix[6]!;
  const m21: number = matrix[7]!;
  const m22: number = matrix[8]!;
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (let o: number = 0; o < coords.length; o += 3) {
    const px: number = coords[o]!;
    const py: number = coords[o + 1]!;
    const pz: number = coords[o + 2]!;
    const x: number = m00 * px + m01 * py + m02 * pz;
    const y: number = m10 * px + m11 * py + m12 * pz;
    const z: number = m20 * px + m21 * py + m22 * pz;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
    if (take !== undefined) take({ x, y, z });
  }
  return {
    min: { x: cx + minX, y: cy + minY, z: cz + minZ },
    max: { x: cx + maxX, y: cy + maxY, z: cz + maxZ },
  };
}
