import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

/** The dense tube skin prepared once for every suite that only reads it. */
export interface IHumanSkinTube {
  /** The prepared skin. Readers instantiate it and never change it. */
  skin: IAutoMovieHumanPreparedSkin;

  /** The contact bake's progress reports in order, empty without contact. */
  progress: readonly string[];
}
