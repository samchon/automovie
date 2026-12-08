/** A gait table row's speed and its duty factor for each named pair. */
export interface ILeggedTableDutyPoint {
  /** The row's speed at the table's reference body. */
  speed: number;

  /** Each pair's stance over stride time, in the reading's pair order. */
  duties: readonly number[];
}
