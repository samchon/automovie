import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * The later launch that ends a flight, as the sweep leaves out the props its
 * performer holds at that launch.
 */
export interface IHandback {
  /**
   * The performer whose later launch ends the flight.
   */
  subject: string;

  /**
   * The film second of that launch, where its own fit meets the prop.
   */
  time: number;

  /**
   * The film second the launching action starts, from which its fit owns the
   * approach.
   */
  start: number;

  /**
   * The launcher's hands that meet the prop at that launch
   * (`IAutoMovieMotionPropLaunch.touching`); none for a launch made with a
   * held instrument, whose holding hands the sweep reads from the grips.
   */
  hands: readonly AutoMovieHumanSide[];
}
