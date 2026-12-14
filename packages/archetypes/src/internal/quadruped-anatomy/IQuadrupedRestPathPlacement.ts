import type { IAutoMovieVector3 } from "@automovie/interface";

/** Root placement and local lift progress at a normalized rise sample. */
export interface IQuadrupedRestPathPlacement {
  readonly root: IAutoMovieVector3;
  readonly pitch: number;
  readonly body: number;
  readonly progress: number;
}
