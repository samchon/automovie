import type { IAutoMovieBodyMeasure } from "@automovie/interface";

/**
 * How far a bare limb reaches from its root joint, so that a scenario places
 * its partners by the striker's own body.
 */
export namespace StrikingLimb {
  /** Metres from the shoulder to the fingertips. */
  export function arm(m: Pick<IAutoMovieBodyMeasure, "upperArm" | "forearm" | "hand">): number {
    return m.upperArm + m.forearm + m.hand;
  }

  /** Metres from the hip through the shank and the pointed foot. */
  export function leg(m: Pick<IAutoMovieBodyMeasure, "thigh" | "shank" | "footLength">): number {
    return m.thigh + m.shank + m.footLength;
  }

  /** Metres from the hip to the front of the folded knee. */
  export function knee(m: Pick<IAutoMovieBodyMeasure, "thigh" | "thighRadius">): number {
    return m.thigh + m.thighRadius;
  }
}
