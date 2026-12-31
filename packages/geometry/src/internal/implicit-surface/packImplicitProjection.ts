import type { AutoMovieGeometryImplicitSkinning } from "../../skinning/AutoMovieGeometryImplicitSkinning";

/**
 * Return sparse xyz shifts in strictly increasing mesh vertex order.
 *
 * @param short How far a vertex stays short of its push, metres. Zero is not stated.
 */
export function packImplicitProjection(
  moved: readonly number[],
  displacement: readonly number[],
  short: number = 0,
): AutoMovieGeometryImplicitSkinning.IProjection {
  const order: number[] = moved
    .map((_: number, index: number): number => index)
    .sort((i: number, j: number): number => moved[i]! - moved[j]!);
  const vertices: Int32Array = new Int32Array(order.length);
  const result: Float64Array = new Float64Array(3 * order.length);
  order.forEach((index: number, at: number): void => {
    vertices[at] = moved[index]!;
    result[3 * at] = displacement[3 * index]!;
    result[3 * at + 1] = displacement[3 * index + 1]!;
    result[3 * at + 2] = displacement[3 * index + 2]!;
  });
  return { vertices, shifts: result, ...(short > 0 && { short }) };
}
