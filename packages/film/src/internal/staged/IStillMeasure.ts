/** One speed that must stay low for a body to be still. */
export interface IStillMeasure {
  /** The speed at a second. */
  speed(second: number): number;

  /** A speed that is not exceeded between two seconds, which may be equal. */
  bound(start: number, end: number): number;

  /** How far the speed at the middle of two seconds is exceeded at most between them. */
  change(start: number, end: number): number;
}
