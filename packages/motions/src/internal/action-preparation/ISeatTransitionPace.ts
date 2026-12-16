/**
 * The source spans a seat transition keeps at their own pace when the
 * authored seconds leave slack around its two events.
 */
export interface ISeatTransitionPace {
  /**
   * Whether the source runs from its start to the first event at its own
   * pace, holding the entry before.
   */
  lead: boolean;

  /**
   * Source seconds after the second event kept at their own pace. Later time
   * reads the rest of the source at its pace. When absent, the rest of the
   * source keeps its pace, and later time holds its end.
   */
  settle?: number;
}
