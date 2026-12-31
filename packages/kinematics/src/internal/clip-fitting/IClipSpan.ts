import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** One touch of the recording without a gap. */
export interface IClipSpan {
  /** Number of the map's entry. */
  readonly contact: number;

  /** Its seconds. */
  readonly during: IAutoMovieMotionInterval;

  /** Width from the root enclosures, before rounding an edge to the display clock. */
  readonly seconds?: number;

  /** Incoming normal speed on the recording, before scaling and retiming. */
  readonly arrives?: number;

  /** A discontinuous change of the support-relative pose at the ending key. */
  readonly cutAfter?: boolean;
}
