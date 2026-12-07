import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

/** The `scope: "tapes"` variant of `Result`. */
export interface IHumanF1NativeTapeBuildResult {
  scope: "tapes";
  trunk: IAutoMovieHumanConicLoft.IFamily;
  breast: IAutoMovieHumanConicLoft.IFamily;
}
