import type { IAutoMovieMesh, IAutoMovieModel } from "@automovie/interface";

import type { IHumanTexturedSkin } from "./IHumanTexturedSkin";

/** Material and eye changes, plus the colours and chart layout to apply to a bound body. */
export interface IHumanTexturePaint
  extends
    Pick<IAutoMovieModel, "materials" | "images" | "parts">,
    Pick<IHumanTexturedSkin, "clipped" | "findings"> {
  readonly colors?: IAutoMovieMesh["colors"];
  readonly layout?: Pick<IAutoMovieMesh, "normals" | "uvs" | "indices"> & Pick<IHumanTexturedSkin, "sources">;
}
