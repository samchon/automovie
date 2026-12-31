import type { IAutoMovieMesh } from "@automovie/interface";

import { resolveSmoothVertices } from "../skinning/resolveSmoothVertices";

/**
 * List the vertices whose place or normal the correctives of a skin can change, increasing. A
 * skin without correctives has none.
 *
 * A face with a moved corner turns, so all of its corners shade anew, with every copy of them
 * that a texture seam made.
 */
export function listSkinReach(
  mesh: Pick<IAutoMovieMesh, "positions" | "normals" | "indices" | "physicalVertices" | "skin">,
  prepared?: Int32Array,
): Int32Array {
  const moved: ArrayLike<number> | undefined = mesh.skin?.correctives?.moved;
  if (!moved?.length) return new Int32Array(0);
  const { indices } = mesh;
  const count: number = mesh.positions.length / 3;
  const smooth: Int32Array = prepared ?? resolveSmoothVertices(mesh);
  const cornerOf = (at: number): number => smooth[indices === null
    ? at
    : indices[at]!]!;
  const moves: Uint8Array = new Uint8Array(count);
  for (let i: number = 0; i < moved.length; ++i) moves[smooth[moved[i]!]!] = 1;
  const reached: Uint8Array = moves.slice();
  const corners: number = indices === null ? count : indices.length;
  for (let at: number = 0; at + 2 < corners; at += 3) {
    const face: readonly number[] = [
      cornerOf(at),
      cornerOf(at + 1),
      cornerOf(at + 2),
    ];
    if (face.some((one) => moves[one] === 1))
      for (const one of face)
      reached[one] =
      1;
  }
  return Int32Array.from({ length: count }, (_, vertex) => vertex).filter(
    (vertex) => reached[smooth[vertex]!] === 1,
  );
}
