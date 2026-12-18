/** One foot's swing, action seconds. */
export interface IAnswerForceSwing {
  /** The swinging foot's bone. */
  bone: string;

  /** When it leaves the floor. */
  lift: number;

  /** When it lands. */
  land: number;
}
