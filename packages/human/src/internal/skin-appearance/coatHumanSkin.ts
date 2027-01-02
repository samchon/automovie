import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { IHumanTexturePaint } from "./IHumanTexturePaint";

/**
 * Apply a skin paint to a bound model in O(1) part metadata without splitting
 * body vertices or copying morph targets.
 *
 * Attachments bind to the original skin geometry. Scalp shading reads vertex
 * colours without needing UVs. Drawing attaches both colours and optional body
 * UVs for the tileable micro-grain normal map.
 */
export function coatHumanSkin(
  { bodyMesh, model }: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "model">,
  { parts, materials, images, colors, uvs }: IHumanTexturePaint,
  use: "drawing" | "scalp" | "attachments",
): IAutoMovieModel {
  const changed: Map<string, IAutoMovieModelPart> = new Map(
    parts.map((part: IAutoMovieModelPart): [string, IAutoMovieModelPart] => [part.id, part]),
  );
  function paintBody(): IAutoMovieMesh {
    if (use === "scalp") {
      return {
        positions: bodyMesh.positions,
        normals: null,
        indices: null,
        uvs: null,
        skin: null,
        ...(bodyMesh.physicalVertices !== undefined
          ? { physicalVertices: bodyMesh.physicalVertices }
          : {}),
        ...(colors !== undefined ? { colors } : {}),
      };
    }
    return {
      ...bodyMesh,
      ...(colors !== undefined ? { colors } : {}),
      ...(uvs !== undefined ? { uvs } : {}),
    };
  }
  return {
    ...model,
    materials,
    images,
    parts: model.parts.map((part: IAutoMovieModelPart): IAutoMovieModelPart =>
      part.id === "body" && use !== "attachments"
        ? { ...part, geometry: { type: "mesh", mesh: paintBody() } }
        : (changed.get(part.id) ?? part),
    ),
  };
}
