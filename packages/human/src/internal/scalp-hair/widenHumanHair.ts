import type { IAutoMovieMesh } from "@automovie/interface";

/**
 * Displacement that doubles the width of every card about its centre line.
 *
 * A card's width is the change of position with its U coordinate, which the two
 * corners of each row give exactly. Scaled by a width factor less one, the
 * result widens hair without new guides.
 *
 * @param mesh Hair whose cards are centred on the middle of the U range.
 * @returns Three numbers per vertex, metres.
 */
export function widenHumanHair(
  mesh: Pick<IAutoMovieMesh, "indices" | "positions" | "uvs">,
): Float32Array {
  const { positions }: typeof mesh = mesh;
  const indices: number[] | null = mesh.indices;
  const uvs: number[] | null = mesh.uvs;
  if (indices === null || uvs === null)
    throw new Error("Expected indexed hair with UVs.");
  const result: Float32Array = new Float32Array(positions.length);
  for (let i: number = 0; i < indices.length; ++i) {
    const a: number = indices[i]!;
    const b: number = indices[i % 3 === 2 ? i - 2 : i + 1]!;
    const span: number = uvs[2 * b]! - uvs[2 * a]!;
    if (uvs[2 * a + 1] !== uvs[2 * b + 1] || span === 0) continue;
    for (const vertex of [a, b])
      for (let axis: number = 0; axis < 3; ++axis)
        result[3 * vertex + axis] = (uvs[2 * vertex]! - 0.5) *
          (positions[3 * b + axis]! - positions[3 * a + axis]!) / span;
  }
  return result;
}
