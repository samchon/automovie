/** A quantity of a contact that the shot does not hold, so a reference stands in for it. */
export interface IContactGap {
  /**
   * What is missing: the body of a participant, the size of one that rings by
   * its size, or the speed at which the participants met.
   */
  readonly missing: "model" | "size" | "speed";

  /** The participant that lacks it, or null for the speed. */
  readonly subject: string | null;
}
