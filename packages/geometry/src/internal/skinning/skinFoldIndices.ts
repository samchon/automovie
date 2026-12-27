import type { IAutoMovieMesh } from "@automovie/interface";

/** An expanded surface has a fresh render vertex at each triangle corner. */
export function skinFoldIndices(
  mesh: Pick<IAutoMovieMesh, "positions" | "indices">,
): ArrayLike<number> {
  if (mesh.indices !== null) return mesh.indices;
  if (mesh.positions.length % 9 !== 0)
    throw new Error("Unindexed skin folds need complete triangles.");
  return Uint32Array.from(
    { length: mesh.positions.length / 3 },
    (_, i: number): number => i,
  );
}
