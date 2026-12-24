import type { IAutoMovieMesh, IAutoMovieMeshSkin } from "@automovie/interface";

import type { IHumanStoredMesh } from "./IHumanStoredMesh";
import { restoreHumanSkinCorrectives } from "./restoreHumanSkinCorrectives";
import { restoreHumanSkinRows } from "./restoreHumanSkinRows";

/**
 * Give the mesh that `storeHumanMesh` stored.
 *
 * @throws {Error} If its binding does not fill it.
 */
export function restoreHumanMesh(stored: IHumanStoredMesh): IAutoMovieMesh {
  const { skin, physicalVertices, positions } = stored;
  return {
    ...stored,
    skin: skin === null ? null : restoreSkin(skin, positions.length / 3),
    ...(physicalVertices && {
      physicalVertices: {
        sources: physicalVertices.sources,
        vertices: Array.from(physicalVertices.vertices, (source): number | null =>
          source === -1 ? null : source,
        ),
      },
    }),
  } as IAutoMovieMesh;
}

function restoreSkin(
  {
    rowLengths,
    boneIndices,
    weights,
    correctives,
    ...rest
  }: NonNullable<IHumanStoredMesh["skin"]>,
  vertexCount: number,
): IAutoMovieMeshSkin {
  return {
    ...rest,
    ...restoreHumanSkinRows(
      { rowLengths, boneIndices, weights },
      vertexCount,
      rest.influences ?? 4,
    ),
    ...(correctives && {
      correctives: restoreHumanSkinCorrectives(correctives, vertexCount),
    }),
  };
}
