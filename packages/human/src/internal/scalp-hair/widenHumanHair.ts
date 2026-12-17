import type { IAutoMovieMesh } from "@automovie/interface";

/**
 * Displacement that doubles the width of every guide about its centre line.
 *
 * A strip's width is the change of position with its U coordinate. Two corners
 * on one row give it exactly, and a stroke's lone tip takes its base's. Scaled
 * by a width factor less one, the result widens hair without new guides.
 *
 * @param mesh Hair whose guides each span the whole U range.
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
  const rows: Uint8Array = new Uint8Array(positions.length / 3);
  for (let i: number = 0; i < indices.length; i += 3) {
    const corners: number[] = indices.slice(i, i + 3);
    for (let k: number = 0; k < 3; ++k) {
      const a: number = corners[k]!;
      const b: number = corners[(k + 1) % 3]!;
      const span: number = uvs[2 * b]! - uvs[2 * a]!;
      if (uvs[2 * a + 1] !== uvs[2 * b + 1] || span === 0) continue;
      for (const vertex of corners) {
        const own: number = vertex === a || vertex === b ? 1 : 0;
        if (rows[vertex]! > own) continue;
        rows[vertex] = own;
        for (let axis: number = 0; axis < 3; ++axis)
          result[3 * vertex + axis] =
            (uvs[2 *
              vertex]! -
              0.5) * (positions[3 * b +
              axis]! -
              positions[3 * a +
              axis]!) / span;
      }
    }
  }
  return result;
}
