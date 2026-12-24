import type { IFrameRates } from "../least-work/IFrameRates";

/** Bounds of the frame of a link over a section. */
export interface ILinkRates extends IFrameRates {
  /**
   * Greatest change of its turning velocity, radians per second squared. The second rate of
   * its turn holds the square of the turning speed too, which a steady turn has.
   */
  readonly spin: number;
}
