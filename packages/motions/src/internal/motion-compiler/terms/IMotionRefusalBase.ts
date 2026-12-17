/** What every refusal of a term states. */
export interface IMotionRefusalBase {
  /** The refused term's operand address. */
  readonly path: string;

  /** The film second of the failure; none when it belongs to no second. */
  readonly second?: number;
}
