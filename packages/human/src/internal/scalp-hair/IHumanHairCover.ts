import type { IAutoMovieMesh } from "@automovie/interface";

import type { IHumanHairAtlas } from "./IHumanHairAtlas";

/** What draws one cut: cards for its locks and ribbons for single hairs. */
export interface IHumanHairCover {
  /** Strips over the locks with their pictures, null for hair without locks. */
  readonly cards: { readonly mesh: IAutoMovieMesh; readonly atlas: IHumanHairAtlas } | null;

  /** Hairs drawn one by one, shaded in their vertex colours. */
  readonly ribbons: IAutoMovieMesh;
}
