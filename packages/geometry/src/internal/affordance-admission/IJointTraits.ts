import type { IAutoMovieVector3 } from "@automovie/interface";

/** How a joint moves. It is all that a calculation reads of the name of a joint. */
export interface IJointTraits {
  /** Whether it turns, in degrees. Otherwise it slides, in metres. */
  readonly turns: boolean;

  /** The unit direction in its frame along which it slides, or about which it turns. */
  readonly way: IAutoMovieVector3;

  /** Whether it has no limit where it states no travel. Any other one then stands. */
  readonly endless: boolean;

  /** Whether it goes as far back as forward where it states no way back. */
  readonly alike: boolean;
}
