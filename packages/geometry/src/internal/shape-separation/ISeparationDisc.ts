import type { ISeparationCore } from "./ISeparationCore";

/** A flat round disc, laid around every point of the hull of a core. */
export interface ISeparationDisc {
  /** Unit axis square to it, in the frame of the core. */
  readonly axis: Float64Array;
  /** Metres, above 0. */
  readonly radius: number;
  /**
   * The same solid with a regular polygon laid around the disc in its place.
   * Nothing of the solid stands out of it.
   */
  readonly outer: ISeparationCore;
  /** Metres by which it stands out at most. */
  readonly margin: number;
}
