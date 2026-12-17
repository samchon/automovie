import type { IAutoMovieHumanF1NativeLaw } from "../f1-contracts/IAutoMovieHumanF1NativeLaw";

/** The `scope: "tapes"` variant of `Request`. */
export interface IHumanF1NativeTapeBuildRequest {
  scope: "tapes";
  fields: IAutoMovieHumanF1NativeLaw.ITapeFields;
}
