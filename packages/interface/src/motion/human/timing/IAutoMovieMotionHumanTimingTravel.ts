/** A movement whose time follows from how far it goes. */
export interface IAutoMovieMotionHumanTimingTravel {
  /** Discriminator: a travel. */
  type: "travel";

  /** Absent from a travel. */
  pause?: never;

  /** Absent from a travel. */
  scale?: never;

  /** Absent from a travel. */
  seconds?: never;

  /** Absent from a travel. */
  source?: never;

  /** Metres travelled. */
  distance: number;

  /**
   * The width of the target the movement stops on, metres; a free movement
   * when absent.
   */
  width?: number;
}
