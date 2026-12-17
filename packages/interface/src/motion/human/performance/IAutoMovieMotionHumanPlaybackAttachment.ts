import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";

/** An interval during which one bone carries a prop. */
export interface IAutoMovieMotionHumanPlaybackAttachment {
  /** Film second the bone takes the prop. */
  start: number;

  /** Film second the bone gives it up. */
  end: number;

  /** Subject id of the person whose bone carries it. */
  subject: string;

  /** The carrying bone. */
  bone: AutoMovieHumanoidBone;

  /**
   * Whether the prop moves relative to the bone during the interval. When it
   * does not, one bone-relative transform holds throughout.
   */
  moving: boolean;
}
