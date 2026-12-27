import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Add the velocity of one witness along the normal, taking B before A.
 * The rows retain the full stride even when only the columns between the links move the gap.
 *
 * @param indices The relative columns, including drift when needed, or null for a full row.
 */
export function projectGap(
  change: Float64Array,
  columns: Float64Array,
  indices: readonly number[] | null,
  origin: IAutoMovieVector3,
  point: IAutoMovieVector3,
  { x: nx, y: ny, z: nz }: IAutoMovieVector3,
  sign: 1 | -1,
): void {
  const x: number = point.x - origin.x;
  const y: number = point.y - origin.y;
  const z: number = point.z - origin.z;
  const p0: number = sign * nx;
  const p1: number = sign * ny;
  const p2: number = sign * nz;
  const p3: number = sign * (y * nz - z * ny);
  const p4: number = sign * (z * nx - x * nz);
  const p5: number = sign * (x * ny - y * nx);
  const stride: number = change.length;
  const size: number = indices?.length ?? stride;
  for (let i: number = 0; i < size; ++i) {
    const column: number = indices === null ? i : indices[i]!;
    let acc: number = change[column]!;
    acc += p0 * columns[column]!;
    acc += p1 * columns[stride + column]!;
    acc += p2 * columns[2 * stride + column]!;
    acc += p3 * columns[3 * stride + column]!;
    acc += p4 * columns[4 * stride + column]!;
    acc += p5 * columns[5 * stride + column]!;
    change[column] = acc;
  }
}
