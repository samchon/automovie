import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * An elbow solved at a knot: the ratio, the wrist, the elbow's place in
 * the world and in the arm's frame on the entry posture.
 */
export interface IKnot {
  ratio: number;
  wrist: IAutoMovieVector3;
  elbow: IAutoMovieVector3;
  place: IAutoMovieVector3;
}
