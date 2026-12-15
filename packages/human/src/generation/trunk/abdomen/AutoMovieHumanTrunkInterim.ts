import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanTrunkSolution,
  IAutoMovieHumanTrunkViewLaws,
} from "@automovie/interface";

import { humanTrunkInterimFoldRadius } from "../../../internal/trunk/trunk-interim/humanTrunkInterimFoldRadius";
import { humanTrunkInterimUpperSites } from "../../../internal/trunk/trunk-interim/humanTrunkInterimUpperSites";

/**
 * The trunk's interim accessors (#3044's rule for priors the campaign has
 * not yet replaced: read from the construction that produces them today,
 * listed as remaining, never refit; `log-body.md`, "Interim accessors"):
 * the trunk's sites above the chest and every fold's
 * radius, each read on the old trunk's solve with no number of its own.
 */
export namespace AutoMovieHumanTrunkInterim {
  /**
   * Torso-only axilla and acromion boundaries above the chest. The old
   * table's upper half-breadth includes the arms, so the shoulder's
   * public biacromial breadth supplies the acromion's lateral place; an upper-arm
   * circle radius medial to it defines the axilla attachment convention.
   * Front/back and quadrant fullness retain the existing outline table.
   * These anatomical knots do not by themselves bound the natural cubic
   * spans: their slope/curvature and reference comparison remain required.
   * The last site is the neck seat, the
   * neck's bottom ring, where the trunk takes the neck's ring by the head's
   * down event: its half width and its front and back midline points are the
   * ring's own (`AutoMovieHumanTrunkNeckSeat`), so the trunk's top meets the
   * ring it continues. Remaining: the neck seat's height is the old solve's.
   *
   * @param solution The old trunk's solve, for the heights and the neck seat.
   * @param measures The person's measures, world mm.
   * @param scale Calibration millimetres per world millimetre.
   * @param crotch The crotch's height, calibration mm.
   * @param stature The stature, calibration mm.
   * @param cervicale Cervicale's back point's forward place, calibration mm.
   * @returns The upper sites, by rising height.
   */
  export function upperSites(
    solution: IAutoMovieHumanTrunkSolution,
    measures: IAutoMovieHumanBodyMeasures,
    scale: number,
    crotch: number,
    stature: number,
    cervicale: number,
  ): IAutoMovieHumanTrunkViewLaws.ILaws["upper"] {
    return humanTrunkInterimUpperSites(
      solution,
      measures,
      scale,
      crotch,
      stature,
      cervicale,
    );
  }

  /**
   * Interim accessor: every fold's radius, the old crotch fold's softness
   * (`AutoMovieHumanTrunkInguinalFold.softness`): 1.25 times the larger of
   * sampling pitch and MAX_GAP. This is operational join softness, not a
   * measured fat thickness or an anatomical rolling radius. A source-owned
   * attachment chord and angle would define a geometric fillet separately.
   *
   * @param solution The old trunk's solve.
   * @returns The radius, calibration mm.
   */
  export function foldRadius(solution: IAutoMovieHumanTrunkSolution): number {
    return humanTrunkInterimFoldRadius(solution);
  }
}
