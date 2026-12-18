import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanTrunkBuild,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";
import { HUMAN_SEAT_RELIEF_FIELD } from "../../trunk/seat-relief/HUMAN_SEAT_RELIEF_FIELD";
import { humanSeatReliefCreate } from "../../trunk/seat-relief/humanSeatReliefCreate";

/**
 * The seat as one setback field for the person's sex, its levels between the
 * crotch and cervicale, its places across the public hip half breadth and its
 * setbacks per stature.
 *
 * @param measures The person's measures, world mm.
 * @param scale Calibration millimetres per world millimetre.
 * @param crotch The crotch's height, calibration mm.
 * @returns The seat's relief on any base part.
 */
export function humanMassInterimSeat(
  measures: IAutoMovieHumanBodyMeasures,
  scale: number,
  crotch: number,
): IAutoMovieHumanTrunkBuild.ISeat {
  return (name: string, part: IAutoMovieViewPart) =>
    humanSeatReliefCreate(
      name,
      part,
      measures.sex === AutoMovieHumanSex.Female
        ? HUMAN_SEAT_RELIEF_FIELD.female
        : HUMAN_SEAT_RELIEF_FIELD.male,
      {
        crotch,
        cervicale: measures.cervicaleHeight * scale,
        half: (measures.hipBreadth * scale) / 2,
        stature: measures.stature * scale,
      },
    );
}
