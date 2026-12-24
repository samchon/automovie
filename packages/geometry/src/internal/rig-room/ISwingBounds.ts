import type { IAutoMovieRigRange } from "@automovie/interface";

/** What both values of a swing may be alone, degrees. `roomOf` gives them at a pose. */
export interface ISwingBounds {
  readonly x: IAutoMovieRigRange;
  readonly y: IAutoMovieRigRange;
}
