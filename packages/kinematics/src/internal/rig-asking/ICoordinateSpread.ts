/** What each coordinate of a rig can be within a part of a box. */
export interface ICoordinateSpread {
  readonly low: Float64Array;
  readonly high: Float64Array;
  /** How far it goes at most when each parameter goes once through its range. */
  readonly way: Float64Array;
}
