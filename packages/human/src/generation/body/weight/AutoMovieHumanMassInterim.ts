import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanTrunkBuild,
  IAutoMovieHumanTrunkSolution,
  IAutoMovieHumanTrunkViewLaws,
} from "@automovie/interface";

import { humanMassInterimBreast } from "../../../internal/body-anatomy/mass-interim/humanMassInterimBreast";
import { humanMassInterimBreastAmplitude } from "../../../internal/body-anatomy/mass-interim/humanMassInterimBreastAmplitude";
import { humanMassInterimGluteal } from "../../../internal/body-anatomy/mass-interim/humanMassInterimGluteal";
import { humanMassInterimGlutealAmplitude } from "../../../internal/body-anatomy/mass-interim/humanMassInterimGlutealAmplitude";

/**
 * The trunk masses' laws: the left breast and gluteal mass, their footprints
 * and bare-wall setbacks from the reference set's mass footprints
 * (`AutoMovieHumanReferenceOutlines.BREAST_FOOTPRINT`, `GLUTEAL_FOOTPRINT`,
 * per stature, estimated from the private reference set: no published source
 * gives a mass's base on its wall; the owner's rule follows the reference
 * where data is short), their profiles today's dome. Public width/depth and
 * the shared generating height define each AP apex; the actual local wall
 * source then defines its projection. The retained wall setback is not that
 * local projection, and the old relief's displaced X/Z is not reused.
 */
export namespace AutoMovieHumanMassInterim {
  /**
   * The breast's retained bare-wall setback, calibration mm: the reference set's projection
   * of the bust point over the chest wall's line, per stature; none for a
   * man (the reading finds no mass on the men's chests). It sizes the bare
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
   * The gluteal mass's retained bare-wall setback, calibration mm: the reference set's
   * projection of the buttock's most posterior point over the sacral wall's
   * line, per stature, women and men apart. Actual mass amplitude is solved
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
   * its profile today's dome. The table's lateral edge is where the skin falls back by the
   * amplitude, so it is the base's near bound (the chest wall curves away
   * beyond it). None for a man.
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
   * The left gluteal mass's law: its target the gluteal apex (the trunk's
   * back line at the buttock point's height, `AutoMovieHumanTrunkLaws`),
   * across at today's apex share of the same public hip half breadth
   * (`AutoMovieHumanGlutealDome.LATERAL`), its four edges from the
   * reference set's footprint for the sex scaled by stature, the lower edge
   * cut off at crotch height as a retained internal module footprint. This is
   * not the public lowest gluteal-furrow datum or an anatomical fold claim;
   * actual contact is read from the same trunk-plus-leg parent source.
   *
   * @param solution The old trunk's solve, for the retained buttock/crotch heights only.
   * @param measures The person's measures, world mm.
   * @param scale Calibration millimetres per world millimetre.
   * @param laws The trunk's laws, for the back line.
   * @param fold The fold's radius, calibration mm.
   * @returns The law, or null where the amplitude leaves none.
   */
  export function gluteal(
    solution: IAutoMovieHumanTrunkSolution,
    measures: IAutoMovieHumanBodyMeasures,
    scale: number,
    laws: IAutoMovieHumanTrunkViewLaws.ILaws,
    fold: number,
  ): IAutoMovieHumanTrunkBuild.IMassLaw | null {
    return humanMassInterimGluteal(solution, measures, scale, laws, fold);
  }
}
