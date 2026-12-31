import { AutoMovieGeometryMeshTopologyOperations } from "@automovie/geometry";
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
  if (
    physicalVertices &&
    physicalVertices.vertices.length * 3 !== positions.length
  )
    throw new Error("Missing physical rows for the restored mesh.");
  const count = physicalVertices
    ? AutoMovieGeometryMeshTopologyOperations.countPhysicalSources(physicalVertices.sources)!
    : 0;
  return {
    ...stored,
    skin: skin === null ? null : restoreSkin(skin, positions.length / 3),
    ...(physicalVertices && {
      physicalVertices: {
        sources: physicalVertices.sources,
        vertices: Array.from(physicalVertices.vertices, (
          source,
        ): number | null => {
          if (source === -1) return null;
          if (!Number.isSafeInteger(source) || source < 0 || source >= count)
            throw new Error("Invalid physical source for the restored mesh.");
          return source;
        }),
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
