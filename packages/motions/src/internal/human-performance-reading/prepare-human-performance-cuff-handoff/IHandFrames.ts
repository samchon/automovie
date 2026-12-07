import type { CuffPointReader } from "./CuffPointReader";

/** A holder's hand at the cuff's seam second and the native step before it. */
export interface IHandFrames {
  /** The hand's frame at the seam second. */
  readonly incoming: CuffPointReader;

  /** The hand's frame one native cloth step earlier. */
  readonly preceding: CuffPointReader;
}
