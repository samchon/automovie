import type { IAutoMovieHumanLoftMesh } from "@automovie/interface";

/**
 * Connect two cyclic rings of equal length whose i-th vertices correspond.
 *
 * @param context Buffers to grow.
 * @param lower Ring at the lower height.
 * @param upper Ring at the higher height, same phase set as `lower`.
 */
export function humanLoftMeshBand(
  context: IAutoMovieHumanLoftMesh.IContext,
  lower: readonly number[],
  upper: readonly number[],
): void {
  if (lower.length !== upper.length)
    throw new Error("A band needs rings with one shared phase set");

  const n: number = lower.length;
  for (let i: number = 0; i < n; i++) {
    const j: number = (i + 1) % n;

    // Two counter-clockwise triangles per quad; see the module note.
    context.indices.push(lower[i]!, upper[i]!, lower[j]!);
    context.indices.push(lower[j]!, upper[i]!, upper[j]!);
  }
}
