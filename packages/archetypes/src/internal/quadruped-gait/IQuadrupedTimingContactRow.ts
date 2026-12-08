/**
 * One gait row's clock with its fore and hind contact durations resolved.
 */
export interface IQuadrupedTimingContactRow {
  /** The row's reference speed, metres per second. */
  speed: number;

  /** The stride period, seconds. */
  stride: number;

  /** The stride period's spread, seconds. */
  deviation: number;

  /** The fore contact duration, seconds. */
  fore: number;

  /** The hind contact duration, seconds. */
  hind: number;

  /** Whether the row states a hind contact apart from the fore. */
  separateHind: boolean;
}
