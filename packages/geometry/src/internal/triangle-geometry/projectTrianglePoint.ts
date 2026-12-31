import { exactTriangleWitness } from "./exactTriangleWitness";
import { writeTriangleProjection } from "./writeTriangleProjection";

/**
 * Recover a selected triangle's nearest point from the original coordinates.
 *
 * @param corners Packed XYZ triples for the three vertices.
 * @param at Scalar offset of the first vertex.
 * @param out Receives the three coordinates, each rounded once.
 * @returns The distance to the triangle in the input units.
 */
export function projectTrianglePoint(
  corners: Float64Array,
  at: number,
  x: number,
  y: number,
  z: number,
  out: Float64Array,
): number {
  const grid: bigint[] = [];
  const exact = exactTriangleWitness(corners, at, at + 3, at + 6, x, y, z, [], grid);
  return writeTriangleProjection(exact, grid, out);
}
