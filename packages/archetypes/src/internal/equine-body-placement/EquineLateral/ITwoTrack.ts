import type { TwoTrackKind } from "./TwoTrackKind";
import type { Side } from "./Side";

/** Leg-yielding or half-pass on a straight leg at an authored angle. */
export interface ITwoTrack {
  /** Selects this figure and names it: `leg-yield` or `half-pass`. */
  kind: TwoTrackKind;
  /** The side the horse moves toward relative to its body. */
  toward: Side;
  /**
   * Degrees between the body heading and the travel heading, above 0 and at
   * most `MAXIMUM`.
   */
  angle: number;
  /** Seconds of the entry and of the recovery, positive. */
  blend: number;
}
