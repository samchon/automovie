import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmConstruction,
  IAutoMovieHumanArmInterim,
  IAutoMovieHumanArmWalk,
} from "@automovie/interface";

import { humanArmInterimEllipseDepth } from "../../internal/arm/arm-interim/humanArmInterimEllipseDepth";
import { humanArmInterimSites } from "../../internal/arm/arm-interim/humanArmInterimSites";

/**
 * The arm's site laws from the person's tapes. Each section's four extents
 * about its centre come from the reference set's arm sections per girth
 * (`AutoMovieHumanReferenceOutlines.UPPER_ARM`, `FOREARM`; estimated from the
 * private reference set: no published source gives a limb section's shape),
 * each times the site's published tape, and each tape owns its fullness.
 *
 * Sites:
 *
 * - The first free deltoid row at .3H, with retained girth multiplier1.026; its
 *   box uses the current biceps template as an explicit family transfer, not
 *   the older polar ArmRows or a claim that .3H is the maximum;
 * - The biceps at the retained half-acromion-radiale station proxy (from GH,
 *   `(AR/2 - actualGHProjection)/H`). Radiale is not olecranon: the published
 *   acromion-to-olecranon midpoint needs its own landmark offset. The upper-arm
 *   shape table is read at half;
 * - The elbow at its centre;
 * - The greatest forearm tape at the existing reference estimate of 0.215
 *   elbow-to-stylion (an observed location, not the measurement definition);
 * - The wrist at stylion (`STYLION_WRIST` short of the wrist centre);
 * - The knuckles at the third metacarpal's head: breadth along the retained
 *   radial u, depth along palmar/dorsal v. The source table's anterior is
 *   body-forward projected normal to the axis; in this thumb-forward bind it is
 *   radial, not palm-normal (estimate_arm_sections and anatomy/arm). The
 *   depth's centred ellipse runs the hand's tape; the final asymmetric source
 *   box has its own tape owner. Depth splits evenly, while the caller preserves
 *   the breadth-centre offset of the same MCP packing.
 *
 * The walk's chart `v` (`t x u`) is lateral on the left arm and medial on the
 * right, so each side takes its lateral and medial extents on its own side.
 */
export namespace AutoMovieHumanArmInterim {
  /**
   * The arm's site laws.
   *
   * @param side The arm.
   * @param inputs The arm's tapes and the hands' dimensions, calibration mm.
   * @param elbow The elbow centre.
   * @param wrist The wrist centre.
   * @param placement Actual GH projection and rigid humerus from the same
   *   production skeleton, calibration mm.
   * @param crease Include the independent public palm-crease path.
   * @param radialCenter The palm breadth-centre offset from MCP3 along radial
   *   u, mm; zero for a caller without the source hand record.
   * @returns The site laws.
   */
  export function sites(
    side: "left" | "right",
    inputs: IAutoMovieHumanArmConstruction.IInputs,
    elbow: AutoMovieVector3Tuple,
    wrist: AutoMovieVector3Tuple,
    placement: IAutoMovieHumanArmInterim.ISitesPlacement,
    crease: boolean | undefined = undefined,
    radialCenter?: number,
  ): IAutoMovieHumanArmWalk.ISiteLaw[] {
    return humanArmInterimSites(
      side,
      inputs,
      elbow,
      wrist,
      placement,
      crease,
      radialCenter,
    );
  }

  /**
   * The depth whose inscribed ellipse with a breadth runs a tape: the root of
   * Ramanujan's second approximation by the Illinois rule, between a sliver and
   * the declared positive depth bracket. A failed approximate solve is refused;
   * the final asymmetric native section owns its separate exact tape.
   *
   * @param breadth The whole breadth, mm.
   * @param girth The tape, mm.
   * @returns The whole depth, mm.
   */
  export function ellipseDepth(breadth: number, girth: number): number {
    return humanArmInterimEllipseDepth(breadth, girth);
  }
}
