import type { IAutoMovieHumanTrunkContext, IAutoMovieHumanTrunkNeckSeat, IAutoMovieHumanTrunkSolver } from "@automovie/interface";
import { AutoMovieHumanShoulderDatum } from "../../../generation/AutoMovieHumanShoulderDatum";
import { AutoMovieHumanTrunkInguinalFold } from "../../../generation/AutoMovieHumanTrunkInguinalFold";
import { AutoMovieHumanTrunkLandmarks } from "../../../generation/AutoMovieHumanTrunkLandmarks";
import { AutoMovieHumanTrunkNeckSeat } from "../../../generation/AutoMovieHumanTrunkNeckSeat";
import { AutoMovieHumanTrunkRows } from "../../../generation/AutoMovieHumanTrunkRows";

import { ringPitch } from "./ringPitch";

/*
 * The fixed landmarks of a solve.
 * Parameter fixed: The fixed inputs.
 * Returns: The context.
 */
export function context(
  fixed: IAutoMovieHumanTrunkSolver.IFixed,
): IAutoMovieHumanTrunkContext {
  // The cervicale at the person's own height (ANSUR II cervicale height),
  // on the back of the neck's ring.
  const seat: IAutoMovieHumanTrunkNeckSeat.ISeat =
    fixed.neckBoundary ?? AutoMovieHumanTrunkNeckSeat.read(fixed.neck!);
  const cervicale: [number, number, number] = [
    seat.back[0],
    fixed.inputs.cervicale,
    0,
  ];
  function at(share: number): number {
    return AutoMovieHumanTrunkLandmarks.at(fixed.crotch, cervicale[1], share);
  }
  const pitch: number = ringPitch(fixed.inputs.hip / (2 * Math.PI));

  return {
    fixed,
    seat,
    cervicale,
    span: cervicale[1] - fixed.crotch,
    buttock: at(AutoMovieHumanTrunkLandmarks.BUTTOCK),
    iliocristale: at(AutoMovieHumanTrunkLandmarks.ILIOCRISTALE),
    omphalion: at(AutoMovieHumanTrunkLandmarks.OMPHALION),
    axilla: fixed.inputs.axilla,
    shoulderY: AutoMovieHumanShoulderDatum.overlapStation(
      fixed.inputs.acromion,
      seat.y,
    ),
    soft: AutoMovieHumanTrunkInguinalFold.softness(
      pitch,
      AutoMovieHumanTrunkRows.MAX_GAP,
    ),
  };
}
