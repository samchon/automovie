import type { IAutoMovieHumanF1NativeLaw } from "../f1-contracts/IAutoMovieHumanF1NativeLaw";

/** The `scope: "all"` variant of `Request`. */
export interface IHumanF1NativeFullBuildRequest {
  scope: "all";
  fields: IAutoMovieHumanF1NativeLaw.IFields;
}
