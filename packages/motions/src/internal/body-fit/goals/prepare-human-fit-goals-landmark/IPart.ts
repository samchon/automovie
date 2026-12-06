import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One point of the landmark, with its bone's place in the posed list.
 */
export interface IPart {
  index: number;
  bone: string;
  point: IAutoMovieVector3 | undefined;
}
