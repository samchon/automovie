import type { IAutoMovieVector3 } from "@automovie/interface";

/** How a joint moves in its own frame. */
export interface IJointTraits {
  /** Whether it turns, in degrees. Otherwise it slides, in metres. */
  readonly turns: boolean;

  /** The unit direction in its frame along which it slides, or about which it turns. */
  readonly way: IAutoMovieVector3;
}
