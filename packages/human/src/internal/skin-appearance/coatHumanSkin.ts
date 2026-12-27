import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { splitHumanSkinMesh } from "../skin-charts/splitHumanSkinMesh";
import type { IHumanTexturePaint } from "./IHumanTexturePaint";

/**
 * Apply a finish to the bound model. Attachments bind to the original skin.
 * Only scalp shade reads the painted surface before the final drawing, and
 * it needs the geometry and physical aliases alone.
 */
export function coatHumanSkin(
  { bodyMesh, model }: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "model">,
  { parts, materials, images, colors, layout }: IHumanTexturePaint,
  use: "drawing" | "scalp" | "attachments",
): IAutoMovieModel {
  const changed: Map<string, IAutoMovieModelPart> = new Map(
    parts.map((part) => [part.id, part]),
  );
  function paint(): IAutoMovieMesh {
    if (!layout) return { ...bodyMesh, colors };
    const source: IAutoMovieMesh = use === "drawing" ? bodyMesh : {
      positions: bodyMesh.positions, normals: null, indices: null, uvs: null, skin: null,
      ...(bodyMesh.physicalVertices && { physicalVertices: bodyMesh.physicalVertices }),
    };
    return splitHumanSkinMesh(source, layout, colors);
  }
  return {
    ...model,
    materials,
    images,
    parts: model.parts.map((part: IAutoMovieModelPart): IAutoMovieModelPart =>
      part.id === "body" && use !== "attachments"
        ? { ...part, geometry: { type: "mesh", mesh: paint() } }
        : (changed.get(part.id) ?? part),
    ),
  };
}
