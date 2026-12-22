import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

/** One bearing of a foot in the world, on the film's clock. */
export interface IFootBearing {
  start: number;
  end: number;

  /** The sole's frame. */
  place: IAutoMovieRigidTransform;

  /** Whether the sole turns with the body, about its ball unless `about` names the heel. */
  free: boolean;
  about?: "heel" | "ball";

  /** Whether the whole sole comes down and leaves at once, or only comes down so. */
  flat?: boolean | "lands";

  /** Degrees that the toes are above the heel as it comes down; the lean of its leg decides when absent. */
  pitch?: number;

  /** A point of each edge that the swing to here crosses, as high as the sole has to stay over it. */
  over?: readonly IAutoMovieVector3[];

  /** Seconds in which it slides here from the bearing it follows at once. */
  slide: number;

  /** The start of the plan in which it ends. */
  opened: number;

  /** Metres that the swing after it rises over the higher place. */
  lift: number;

  /** The second within the swing after it at which that swing is highest. Halfway when absent. */
  apex?: number;
}
