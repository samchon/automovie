import type { IAutoMovieHumanF1 } from "../f1-contracts/IAutoMovieHumanF1";

/** The `scope: "all"` variant of `Result`. */
export interface IHumanF1NativeFullBuildResult {
  scope: "all";
  assembly: IAutoMovieHumanF1.IAssembly;
}
