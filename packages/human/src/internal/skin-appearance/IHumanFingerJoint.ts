import type { IAutoMovieVector3 } from "@automovie/interface";

/** One joint of a finger at rest, or the root of a finger where it leaves the palm, as the skin over it reads it. */
export interface IHumanFingerJoint {
  /** The hand that it belongs to. */
  readonly side: "left" | "right";

  /** What lies there. A thumb has no knuckle of the hand's row and no middle joint. */
  readonly place: "knuckle" | "middle" | "end" | "root";

  /** Finger, from 0 of the thumb to 4 of the little one. */
  readonly finger: number;

  /** Its place, metres. */
  readonly at: IAutoMovieVector3;

  /** Unit way of the finger over it, toward the tip. */
  readonly along: IAutoMovieVector3;

  /** Unit way out of the back of the finger. */
  readonly back: IAutoMovieVector3;

  /** Unit way across the finger. */
  readonly across: IAutoMovieVector3;
}
