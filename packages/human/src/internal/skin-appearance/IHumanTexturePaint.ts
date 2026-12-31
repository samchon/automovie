import type { IAutoMovieMesh, IAutoMovieModel } from "@automovie/interface";

import type { IHumanSkinUnwrap } from "../skin-charts/IHumanSkinUnwrap";
import type { IHumanTexturedSkin } from "./IHumanTexturedSkin";

/** Material and eye changes, plus the colours and chart layout to apply to a bound body. */
export interface IHumanTexturePaint
  extends
    Pick<IAutoMovieModel, "materials" | "images" | "parts">,
    Pick<IHumanTexturedSkin, "clipped" | "findings"> {
  readonly colors?: IAutoMovieMesh["colors"];
  /** Retain the chart frames and density beside the split rows, never the per-pixel raster. */
  readonly layout?: IHumanSkinUnwrap & Pick<IAutoMovieMesh, "normals"> & {
    /** Requested fine texel in metres, before any packing enlargement. */
    readonly texel: number;
  };
  /** Mean tissue factors at the two eye corners, before the fade into the lids. */
  readonly wall?: readonly number[];
}
