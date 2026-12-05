/**
 * Where the body and the hands are.
 */
export interface IState {
  /**
   * The stance, metres along the step line from the entry's.
   */
  x: number;

  /**
   * The carrying hand's place on the axis, metres out of the mouth.
   */
  uA: number;

  /**
   * The steadying hand's place on the axis, metres out of the mouth.
   */
  uB: number;

  /**
   * How far the carrying hand has slid along the staff from its entry grip,
   * away from the working point, metres.
   */
  slide: number;
}
