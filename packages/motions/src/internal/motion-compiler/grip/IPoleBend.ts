import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A hinged pole that bends between its planted tip and one grip. */
export interface IPoleBend {
  /** The hinges between the tip and the grip, from the tip up. */
  hinges: readonly string[];

  /** The tip's distance from the grip while the pole is straight, metres. */
  straight: number;

  /**
   * Find the hinge travels that bring the tip to a distance from the grip.
   *
   * @param chord The distance, metres.
   * @param filmTime The film second, for the findings.
   * @returns Each hinge's travel in degrees, in the order of `hinges`.
   */
  fit(
    chord: number,
    filmTime: number,
  ): IAutoMovieResult<readonly number[], IAutoMovieMotionError, null>;

  /**
   * Pose the tip at hinge travels.
   *
   * @param travel Each hinge's travel in degrees, in the order of `hinges`.
   * @param filmTime The film second, for the findings.
   * @returns The tip in the prop's frame, metres.
   */
  tip(
    travel: readonly number[],
    filmTime: number,
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null>;
}
