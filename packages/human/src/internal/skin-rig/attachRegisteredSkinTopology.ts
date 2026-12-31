import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
} from "@automovie/interface";

import { humanSkinPhysicalRows } from "./humanSkinPhysicalRows";
import { restoreHumanSkin } from "./restoreHumanSkin";

// Publish topology before a texture chart duplicates a row. The bound
// meshes belong to the compiler and may still be read by the archive.
export function attachRegisteredSkinTopology(
  prepared: Omit<IAutoMovieHumanPreparedSkin, "coordinate" | "locate" | "instantiate">,
  settledBodyMesh?: IAutoMovieMesh,
): IAutoMovieHumanPreparedSkin {
  const drawings: Map<IAutoMovieMesh, IAutoMovieMesh> = new Map<IAutoMovieMesh, IAutoMovieMesh>();
  humanSkinPhysicalRows(prepared, (mesh, rows): void => {
    drawings.set(
      mesh,
      settledBodyMesh !== undefined && mesh === prepared.bodyMesh
        ? settledBodyMesh
        : { ...mesh, physicalVertices: rows },
    );
  });
  // The drawing and the named rig parts share the same mesh headers.
  return restoreHumanSkin({
    ...prepared,
    bodyMesh: drawings.get(prepared.bodyMesh)!,
    eyeMeshes: prepared.eyeMeshes.map(
      (
        eye: typeof prepared.eyeMeshes[number],
      ): typeof prepared.eyeMeshes[number] => ({
        ...eye,
        mesh: drawings.get(eye.mesh)!,
      }),
    ),
    mouthMeshes: prepared.mouthMeshes.map(
      (
        part: typeof prepared.mouthMeshes[number],
      ): typeof prepared.mouthMeshes[number] => ({
        ...part,
        mesh: drawings.get(part.mesh)!,
      }),
    ),
    model: {
      ...prepared.model,
      parts: prepared.model.parts.map(
        (
          part: typeof prepared.model.parts[number],
        ): typeof prepared.model.parts[number] => {
          const { geometry } = part;
          const mesh: IAutoMovieMesh | undefined = geometry.type === "mesh"
            ? drawings.get(geometry.mesh)
            : undefined;
          return mesh ? { ...part, geometry: { type: "mesh", mesh } } : part;
        },
      ),
    },
  });
}
