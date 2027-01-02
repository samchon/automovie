import type { IAutoMovieMesh, IAutoMovieModel } from "@automovie/interface";

import type { IHumanTexturedSkin } from "./IHumanTexturedSkin";

/**
 * Material, image and eye updates plus per-vertex body colours and optional
 * body UVs to coat onto an immutable bound skin without splitting vertices.
 */
export interface IHumanTexturePaint
  extends
    Pick<IAutoMovieModel, "materials" | "images" | "parts">,
    Pick<IHumanTexturedSkin, "clipped" | "findings"> {
  /** Per-vertex linear RGB factors over `human.skin.baseColor`, matching `bodyMesh` vertex count. */
  readonly colors?: IAutoMovieMesh["colors"];

  /** Optional normalized cylindrical UVs for tileable micro-grain normal mapping (`2 * vertexCount`). */
  readonly uvs?: IAutoMovieMesh["uvs"];
}
