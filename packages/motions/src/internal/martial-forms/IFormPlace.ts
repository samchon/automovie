import type { IAutoMovieMotionFrameTargetProportional } from "@automovie/interface";

/** One place of a form's hand, measured from the shoulder that carries it. */
export interface IFormPlace {
  /** Outward from the shoulder to the hand's own side, or on the midline. */
  out: NonNullable<IAutoMovieMotionFrameTargetProportional.IDistance["shares"]> | "midline";

  /** Above the shoulder. */
  up: NonNullable<IAutoMovieMotionFrameTargetProportional.IDistance["shares"]>;

  /** Ahead of the shoulder. */
  ahead: NonNullable<IAutoMovieMotionFrameTargetProportional.IDistance["shares"]>;

  /** Where the palm faces: `in` is toward the midline. */
  palm: "up" | "down" | "ahead" | "in";

  /** Whether the arm reaches out to its whole length, as a punch does. */
  extended?: true;
}
