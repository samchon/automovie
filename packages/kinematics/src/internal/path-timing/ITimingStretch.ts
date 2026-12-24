/** Where one stretch of a way lies and how fast it is entered and left. */
export interface ITimingStretch {
  /** Parameter at its begin. */
  readonly from: number;

  /** Parameter at its end. */
  readonly to: number;

  /** Change of the parameter per second at the begin. */
  readonly start: number;

  /** Change of the parameter per second at the end. */
  readonly end: number;
}
