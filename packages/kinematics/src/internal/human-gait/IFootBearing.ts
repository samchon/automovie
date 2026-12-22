import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** One bearing of a foot in the world, on the film's clock. */
export interface IFootBearing {
  start: number;
  end: number;

  /** The sole's frame. */
  place: IAutoMovieRigidTransform;

  /** Whether the sole turns about its ball with the body. */
  free: boolean;

  /** Seconds in which it slides here from the bearing it follows at once. */
  slide: number;

  /** The start of the plan in which it ends. */
  opened: number;

  /** Metres that the swing after it rises over the higher place. */
  lift: number;
}
