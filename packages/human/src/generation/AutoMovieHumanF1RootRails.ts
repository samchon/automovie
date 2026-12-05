import { humanF1RootRailsArm } from "../internal/shape-curves/f1-root-rails/humanF1RootRailsArm";
import { humanF1RootRailsForArm } from "../internal/shape-curves/f1-root-rails/humanF1RootRailsForArm";
import { humanF1RootRailsLanding } from "../internal/shape-curves/f1-root-rails/humanF1RootRailsLanding";
import { humanF1RootRailsNose } from "../internal/shape-curves/f1-root-rails/humanF1RootRailsNose";

/** Actual accepted F1 periodic rail control values, mm; shared by declaration and full-domain native protection. */
export namespace AutoMovieHumanF1RootRails {
  /** Actual periodic arm rail control values, in millimetres. */
  export const arm = humanF1RootRailsArm;

  /** Original stored/twin phase map, shared by construction and root calibration. */
  export function forArm(side: 1 | -1): number[] {
    return humanF1RootRailsForArm(side);
  }

  /** Actual accepted nose rail control values, in millimetres. */
  export const nose = humanF1RootRailsNose;

  /** Named landing contract for the authored root stations, in millimetres. */
  export interface ILanding {
    /** Landing station for the arm rail. */
    arm: number;
    /** Landing station for the leg rail. */
    leg: number;
    /** Landing station for the breast rail. */
    breast: number;
    /** Landing station for the nose rail. */
    nose: number;
  }

  /**
   * Where each child's band lands on it, mm past the child's first knot: the single owner of the native root caliper sites
   * (`AutoMovieHumanF1NativeCalibration.RAIL`) and, once integrated, of `AutoMovieHumanF1.RAIL_MM`. The arm's is its periodic rail's
   * farthest landing and the nose's its nearest, read from the two rail tables above; the leg's 6 mm and the breast's 1 mm are the single
   * landing stations of the leg's split band and the mammary port, f1's authored values (`AutoMovieHumanF1.RAIL_MM`, which documents
   * them). Leaf data with no import, so the calibration and the figure share it without a module cycle.
   */
  export const landing = humanF1RootRailsLanding;
}
