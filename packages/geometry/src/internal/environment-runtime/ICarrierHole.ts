/** A doorway in a wall along the way of a carrier, metres. */
export interface ICarrierHole {
  /** The stop whose doors stand there. */
  readonly stop: string;

  /** Its limits along the way. */
  readonly from: number;
  readonly to: number;

  /** Its limits across the way in the wall. */
  readonly low: number;
  readonly high: number;
}
