import type { ITrackEnd } from "./ITrackEnd";

/**
 * How one frame is seen from another over a span without a knot: the cubics through both
 * ends, and how far the true movement can be from them.
 *
 * All numbers are metres, radians and seconds.
 */
export interface ITrackSpan {
  /** Length of the span, above 0. */
  readonly seconds: number;

  /** The begin, read from the right. */
  readonly begin: ITrackEnd;

  /** The end, read from the left. */
  readonly end: ITrackEnd;

  /** Four control values of the cubic of x, y and z of the place. */
  readonly place: readonly (readonly number[])[];

  /** Four control values of the cubic of x, y and z of the first, second and third axis. */
  readonly axes: readonly (readonly number[])[];

  /**
   * Greatest distance of the place from its cubic, then that of the first and the second
   * rate from those of the cubic. Infinite where no fourth rate is known.
   */
  readonly placeErrors: readonly [number, number, number];

  /** The same for each axis, whose length is 1. */
  readonly axesErrors: readonly [number, number, number];

  /** Greatest speed of the place. */
  readonly speed: number;

  /** Greatest turning speed, radians. */
  readonly turning: number;
}
