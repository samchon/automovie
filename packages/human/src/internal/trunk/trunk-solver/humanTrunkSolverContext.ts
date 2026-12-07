import type { IAutoMovieHumanTrunkContext, IAutoMovieHumanTrunkNeckSeat, IAutoMovieHumanTrunkSolver } from "@automovie/interface";
import { HUMAN_TRUNK_LANDMARKS_BUTTOCK } from "../trunk-landmarks/HUMAN_TRUNK_LANDMARKS_BUTTOCK";
import { HUMAN_TRUNK_LANDMARKS_ILIOCRISTALE } from "../trunk-landmarks/HUMAN_TRUNK_LANDMARKS_ILIOCRISTALE";
import { HUMAN_TRUNK_LANDMARKS_OMPHALION } from "../trunk-landmarks/HUMAN_TRUNK_LANDMARKS_OMPHALION";
import { HUMAN_TRUNK_ROWS_MAX_GAP } from "../trunk-rows/HUMAN_TRUNK_ROWS_MAX_GAP";
import { humanShoulderDatumOverlapStation } from "../../arm/shoulder-datum/humanShoulderDatumOverlapStation";
import { humanTrunkInguinalFoldSoftness } from "../trunk-inguinal-fold/humanTrunkInguinalFoldSoftness";
import { humanTrunkLandmarksAt } from "../trunk-landmarks/humanTrunkLandmarksAt";
import { humanTrunkNeckSeatRead } from "../trunk-neck-seat/humanTrunkNeckSeatRead";
import { humanTrunkSolverRingPitch } from "./humanTrunkSolverRingPitch";


/**
 * The fixed landmarks of a solve.
 * Parameter fixed: The fixed inputs.
 * Returns: The context.
 */
export function humanTrunkSolverContext(
  fixed: IAutoMovieHumanTrunkSolver.IFixed,
): IAutoMovieHumanTrunkContext {
  // The cervicale at the person's own height (ANSUR II cervicale height),
  // on the back of the neck's ring.
  const seat: IAutoMovieHumanTrunkNeckSeat.ISeat =
    fixed.neckBoundary ?? humanTrunkNeckSeatRead(fixed.neck!);
  const cervicale: [number, number, number] = [
    seat.back[0],
    fixed.inputs.cervicale,
    0,
  ];
  function at(share: number): number {
    return humanTrunkLandmarksAt(fixed.crotch, cervicale[1], share);
  }
  const pitch: number = humanTrunkSolverRingPitch(fixed.inputs.hip / (2 * Math.PI));

  return {
    fixed,
    seat,
    cervicale,
    span: cervicale[1] - fixed.crotch,
    buttock: at(HUMAN_TRUNK_LANDMARKS_BUTTOCK),
    iliocristale: at(HUMAN_TRUNK_LANDMARKS_ILIOCRISTALE),
    omphalion: at(HUMAN_TRUNK_LANDMARKS_OMPHALION),
    axilla: fixed.inputs.axilla,
    shoulderY: humanShoulderDatumOverlapStation(
      fixed.inputs.acromion,
      seat.y,
    ),
    soft: humanTrunkInguinalFoldSoftness(
      pitch,
      HUMAN_TRUNK_ROWS_MAX_GAP,
    ),
  };
}
