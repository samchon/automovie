import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

/** One skin's folds, with the vertices that they move as bits. */
export interface IHumanStoredSkinCorrectives extends Pick<
  IAutoMovieMeshSkinCorrectives,
  "folds"
> {
  /** One bit per skin vertex, lowest first, set where a fold moves it. */
  movedBits: Uint8Array;
}
