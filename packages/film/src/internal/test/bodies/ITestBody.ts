import type { AutoMovieHumanoidBone, IAutoMovieSkeleton, IAutoMovieVector3 } from "@automovie/interface";

/** A small rig of one kind of body, which a test asks by the body's own words. */
export interface ITestBody {
  /** Also the id of the skeleton. */
  readonly id: string;

  /** A fresh skeleton, so a test may change it. */
  readonly skeleton: () => IAutoMovieSkeleton;

  /** The name the skeleton gives a joint of the body. */
  readonly slot: (joint: string) => AutoMovieHumanoidBone;

  /**
   * The place of every joint in the rest pose, in metres.
   *
   * No joint is turned at rest, so a place is the plain sum of the offsets from
   * the root. No code under test takes part in it.
   */
  readonly rest: Readonly<Record<string, IAutoMovieVector3>>;

  /** The runs of joints between branches, each from its base to its end. */
  readonly limbs: readonly (readonly string[])[];
}
