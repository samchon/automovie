/** A contact, a goal or a grip that holds one body to others for a while. */
export interface IMotionHold {
  /** The performer whose term it is. */
  readonly performer: string;

  /** Subjects of the entities, props and performers it holds to. */
  readonly others: readonly string[];

  /** Film second it begins to hold. */
  readonly start: number;

  /** Film second it holds for the last time. */
  readonly end: number;
}
