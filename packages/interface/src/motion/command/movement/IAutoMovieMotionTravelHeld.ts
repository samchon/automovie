/** A joint kept at one value throughout, such as a laid gun's elevation. */
export interface IAutoMovieMotionTravelHeld {
  /** The kept joint. */
  readonly type: "held";

  /** The revolute, continuous or prismatic link. */
  readonly link: string;

  /** Its value, in the joint's unit. */
  readonly value: number;
}
