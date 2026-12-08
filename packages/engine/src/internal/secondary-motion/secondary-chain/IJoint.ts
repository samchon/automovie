import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One segment's readers.
 */
export interface IJoint {
  /** The segment's rest offset after the live scale and rotation. */
  rest: (frame: IAutoMovieTransform) => IAutoMovieVector3;

  /**
   * Its displacement from its carriage, centre space, at a second.
   */
  displacement: (index: number, t: number) => IAutoMovieVector3;

  /**
   * Its collision radius, metres.
   */
  radius: number;
}
