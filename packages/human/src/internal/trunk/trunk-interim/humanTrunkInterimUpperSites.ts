import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanTrunkSolution,
  IAutoMovieHumanTrunkViewLaws,
} from "@automovie/interface";

import { HUMAN_REFERENCE_OUTLINES_TRUNK } from "../../body-anatomy/reference-outlines/HUMAN_REFERENCE_OUTLINES_TRUNK";
import { humanReferenceOutlinesAt } from "../../body-anatomy/reference-outlines/humanReferenceOutlinesAt";
import { HUMAN_TRUNK_VIEW_PART_GAP } from "../trunk-view-part/HUMAN_TRUNK_VIEW_PART_GAP";

/**
 * Torso-only axilla and acromion boundaries above the chest. The shoulder's
 * public biacromial breadth supplies the acromion's lateral place; an upper-arm
 * circle radius medial to it defines the axilla attachment convention.
 * Front/back and quadrant fullness are the trunk's outline table's.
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
export function humanTrunkInterimUpperSites(
  solution: IAutoMovieHumanTrunkSolution,
  measures: IAutoMovieHumanBodyMeasures,
  scale: number,
  crotch: number,
  stature: number,
  cervicale: number,
): IAutoMovieHumanTrunkViewLaws.ILaws["upper"] {
  const top: number = measures.cervicaleHeight * scale;
  function table(
    site: string,
    y: number,
    half: number,
  ): IAutoMovieHumanTrunkViewLaws.ILaws["upper"][number] {
    const share: number = (y - crotch) / (top - crotch);
    function read(column: string): number {
      return humanReferenceOutlinesAt(
        HUMAN_REFERENCE_OUTLINES_TRUNK,
        column,
        share,
      );
    }
    return {
      site,
      y,
      half,
      front: cervicale + read("front") * stature,
      back: cervicale + read("back") * stature,
      shoulder: (read("shoulderFront") + read("shoulderBack")) / 2,
    };
  }
  const seat: IAutoMovieHumanTrunkSolution["seat"] = solution.seat;
  const chest: number = solution.landmarks.bustPoint[1];
  // The shoulder point stands at public biacromial/2 and the axilla one
  // upper-arm circle radius medial to it. The latter is an explicit
  // geometric attachment convention, not a fitted anatomical ratio.
  const shoulder: [number, number, number] = solution.landmarks.shoulder;
  const radius: number =
    (measures.upperArmCircumference * scale) / (2 * Math.PI);
  const upper: IAutoMovieHumanTrunkViewLaws.ILaws["upper"] = [
    table("axilla", measures.axillaHeight * scale, shoulder[2] - radius),
    table("acromion", shoulder[1], shoulder[2]),
  ].filter(
    (site: IAutoMovieHumanTrunkViewLaws.ILaws["upper"][number]): boolean =>
      site.y > chest + HUMAN_TRUNK_VIEW_PART_GAP &&
      site.y < seat.y - HUMAN_TRUNK_VIEW_PART_GAP,
  );
  return [
    ...upper,
    {
      ...table("neck", seat.y, seat.width),
      front: seat.front[0],
      back: seat.back[0],
    },
  ];
}
