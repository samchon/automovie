import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanTrunkBuild,
  IAutoMovieHumanTrunkViewLaws,
} from "@automovie/interface";

import { humanMassInterimBreast } from "../../../internal/body-anatomy/mass-interim/humanMassInterimBreast";
import { humanMassInterimBreastAmplitude } from "../../../internal/body-anatomy/mass-interim/humanMassInterimBreastAmplitude";
import { humanMassInterimGlutealAmplitude } from "../../../internal/body-anatomy/mass-interim/humanMassInterimGlutealAmplitude";
import { humanMassInterimSeat } from "../../../internal/body-anatomy/mass-interim/humanMassInterimSeat";

/**
 * The trunk masses' laws: the left breast, the seat, and their bare-wall
 * setbacks from MakeHuman's average bodies against the same bodies at the
 * least breast or buttock volume
 * (`AutoMovieHumanReferenceOutlines.BREAST_FOOTPRINT`, `GLUTEAL_FOOTPRINT`,
 * per stature), the breast's profile today's dome. Public width/depth and
 * the shared generating height define each AP apex; the actual local wall
 * source then defines its projection. The retained wall setback is not that
 * local projection, and the old relief's displaced X/Z is not reused.
 */
export namespace AutoMovieHumanMassInterim {
  /**
   * The breast's retained bare-wall setback, calibration mm: the projection
   * of the bust point over the chest wall, per stature; none for a man. It sizes the bare
   * wall only; the actual mass amplitude is the AP apex minus its own local
   * source wall, not this difference between whole-depth boxes.
   *
   * @param measures The person's measures, world mm.
   * @param scale Calibration millimetres per world millimetre.
   * @returns The retained bare-wall setback, mm, zero where there is no breast.
   */
  export function breastAmplitude(
    measures: IAutoMovieHumanBodyMeasures,
    scale: number,
  ): number {
    return humanMassInterimBreastAmplitude(measures, scale);
  }

  /**
   * The gluteal mass's retained bare-wall setback, calibration mm: the
   * projection of the buttock's most posterior point over the bare wall, per stature, women and men apart. Actual mass amplitude is solved
   * separately from the declared posterior apex and its local source wall.
   *
   * @param measures The person's measures, world mm.
   * @param scale Calibration millimetres per world millimetre.
   * @returns The retained bare-wall setback, mm.
   */
  export function glutealAmplitude(
    measures: IAutoMovieHumanBodyMeasures,
    scale: number,
  ): number {
    return humanMassInterimGlutealAmplitude(measures, scale);
  }

  /**
   * The left breast's law: the AP apex at the same height as the chest tape,
   * its Z exactly half the public bust-point width and its X the back source
   * plus whole chest depth. The old relieved point's displaced X/Z is not
   * transferred. Its four footprint edges retain the reference ratios and
   * its profile today's dome. None for a man.
   *
   * @param measures The person's measures, world mm.
   * @param scale Calibration millimetres per world millimetre.
   * @param laws The shared source height and back line, calibration mm.
   * @param fold The fold's radius, calibration mm.
   * @returns The law, or null where there is no breast.
   */
  export function breast(
    measures: IAutoMovieHumanBodyMeasures,
    scale: number,
    laws: IAutoMovieHumanTrunkViewLaws.ILaws,
    fold: number,
  ): IAutoMovieHumanTrunkBuild.IMassLaw | null {
    return humanMassInterimBreast(measures, scale, laws, fold);
  }

  /**
   * The seat on the bare trunk and both legs: how far MakeHuman's average
   * body for the sex stands behind itself without its buttocks target, along
   * level lines running front to back, by level between the crotch and
   * cervicale and place across the public hip half breadth, per stature. Each
   * part takes the field at its own base points as a relief along `-x`, so
   * every part's points on one level line move together.
   *
   * @param measures The person's measures, world mm.
   * @param scale Calibration millimetres per world millimetre.
   * @param crotch The crotch's height, calibration mm.
   * @returns The seat's relief on any base part.
   */
  export function seat(
    measures: IAutoMovieHumanBodyMeasures,
    scale: number,
    crotch: number,
  ): IAutoMovieHumanTrunkBuild.ISeat {
    return humanMassInterimSeat(measures, scale, crotch);
  }
}
