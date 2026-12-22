/**
 * What becomes of the root's own movement when an action repeats: its heading,
 * its height and its place on the ground, each decided apart.
 */
export interface IAutoMovieMotionRootPolicy {
  /** The turn about the vertical. */
  readonly heading: IAutoMovieMotionRootPolicy.IAxis;

  /** The movement along the vertical. */
  readonly height: IAutoMovieMotionRootPolicy.IAxis;

  /** The movement over the ground, in both of its directions. */
  readonly ground: IAutoMovieMotionRootPolicy.IAxis;
}

export namespace IAutoMovieMotionRootPolicy {
  /** One part of the root's movement. */
  export interface IAxis {
    /**
     * `baked` keeps the movement, and each pass goes on from where the last one
     * ended. `stripped` takes it out, and every pass plays in place.
     */
    readonly motion: "baked" | "stripped";

    /**
     * Where the first pass starts. `preserveStart` takes the value the action is
     * entered with. `origin` takes the frame the performer was placed in.
     */
    readonly origin: "origin" | "preserveStart";
  }
}
