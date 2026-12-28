import type {
  AutoMovieCompilerSide,
  IAutoMovieVector3,
} from "@automovie/interface";

/** What a camera placement reads at one instant: the clock and the places it follows. */
export interface ICameraSample {
  readonly filmSecond: number;

  /** From which side a jump at this instant is read. Absent, from the right. */
  readonly side?: AutoMovieCompilerSide;

  /**
   * World point of a frame that the shot names, by the object that states it: the frame
   * of a region, the target of a camera or of a focus, or the selector of a fact. Null
   * where it has no place, such as on a body that does not exist then.
   */
  place(key: object): IAutoMovieVector3 | null;

  /**
   * World points of an environment anchor or region addressed by its path in a
   * shot subject region. Null when the path is unknown or has no place.
   */
  environmentPoints?(
    path: readonly [string, ...string[]],
  ): readonly IAutoMovieVector3[] | null;
}
