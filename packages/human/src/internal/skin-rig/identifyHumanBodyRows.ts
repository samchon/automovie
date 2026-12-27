import type { IAutoMovieMesh } from "@automovie/interface";

/**
 * Give a body solver the physical points of the indexed Human construction.
 * Material seams are joined before binding. Rounding can put independent
 * points at one position. Keep any supplied seam table, including nulls.
 * The public mesh and its archive do not acquire this private table.
 */
export function identifyHumanBodyRows(mesh: IAutoMovieMesh): IAutoMovieMesh {
  const count = mesh.positions.length / 3;
  if (mesh.physicalVertices !== undefined || count === 0) return mesh;
  const folds = mesh.skin?.correctives;
  if (
    !mesh.skin?.strain &&
    !mesh.contact &&
    !(folds?.folds.length &&
    folds.moved.length)
  )
    return mesh;
  return {
    ...mesh,
    physicalVertices: {
      sources: [{ domain: "human.body", id: 0, count }],
      vertices: Array.from({ length: count }, (_, row) => row),
    },
  };
}
