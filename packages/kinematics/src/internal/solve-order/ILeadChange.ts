/** The time in which the lead goes over from one leader of a body to the next. */
export interface ILeadChange {
  /** Number of the moment at which the later one begins. */
  readonly from: number;

  /** Number of the moment at which the earlier one ends. */
  readonly to: number;
}
