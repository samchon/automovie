import type { IAutoMovieHumanF1NativeLaw } from "@automovie/interface";

/** The `scope: "tapes"` variant of `Request`. */
export interface IHumanF1NativeTapeBuildRequest {
  scope: "tapes";
  fields: IAutoMovieHumanF1NativeLaw.ITapeFields;
}
