import { squareOf } from "../scalar-arithmetic/squareOf";

/** Read the unit normal and the share of the area of each corner of a surface. */
export function measureCorners(
  positions: Float64Array,
  indices: Uint32Array,
): { readonly normals: Float64Array; readonly areas: Float64Array } {
  const normals: Float64Array = new Float64Array(positions.length);
  const areas: Float64Array = new Float64Array(positions.length / 3);
  for (let first: number = 0; first < indices.length; first += 3) {
    const [a, b, c] = [0, 1, 2].map(
      (side) => 3 * indices[first + side]!,
    ) as [number, number, number];
    const [ux, uy, uz] = [0, 1, 2].map(
      (axis) => positions[b + axis]! - positions[a + axis]!,
    ) as [number, number, number];
    const [vx, vy, vz] = [0, 1, 2].map(
      (axis) => positions[c + axis]! - positions[a + axis]!,
    ) as [number, number, number];
    const across: readonly number[] = [
      uy * vz - uz * vy,
      uz * vx - ux * vz,
      ux * vy - uy * vx,
    ];
    const area: number = Math.sqrt(squareOf(across[0]!) + squareOf(across[1]!) + squareOf(across[2]!)) /
      2;
    for (const corner of [a, b, c]) {
      areas[corner / 3] = areas[corner / 3]! + area / 3;
      for (const axis of [0, 1, 2])
        normals[corner + axis] = normals[corner + axis]! + across[axis]!;
    }
  }
  for (let corner: number = 0; corner < normals.length; corner += 3) {
    const length: number = Math.sqrt(
      squareOf(normals[corner]!) + squareOf(normals[corner + 1]!) + squareOf(normals[corner + 2]!),
    );
    if (length > 0)
      for (const axis of [0, 1, 2])
        normals[corner +
        axis] =
        normals[corner +
        axis]! / length;
  }
  return { normals, areas };
}
