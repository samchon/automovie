import type {
  AutoMovieHumanSex,
  IAutoMovieHumanHandMeasures,
} from "@automovie/interface";

import { humanArmConstructionExpected } from "../../internal/arm/arm-construction/humanArmConstructionExpected";
import { humanArmConstructionOwns } from "../../internal/arm/arm-construction/humanArmConstructionOwns";

/**
 * What the arm's construction owns, and the hand measures it assumes for a
 * person whose hands are not measured.
 */
export namespace AutoMovieHumanArmConstruction {
  /**
   * Whether a chain belongs to an arm.
   *
   * @param name Chain name.
   * @returns Whether the arm's construction owns it.
   */
  export function owns(name: string): boolean {
    return humanArmConstructionOwns(name);
  }

  /**
   * Hand measures of a person whose hands are not measured, world
   * millimetres: hand length on stature (ANSUR II), palm and thumb as its
   * surveys' shares of hand length, and hand breadth on the hand
   * circumference (ANSUR 1988).
   *
   * @param stature Stature, mm.
   * @param tape Hand circumference, mm.
   * @param sex The person's sex.
   * @param scale Calibration millimetres per world millimetre.
   * @returns The hand's measures.
   */
  export function expected(
    stature: number,
    tape: number,
    sex: AutoMovieHumanSex,
    scale: number,
  ): IAutoMovieHumanHandMeasures {
    return humanArmConstructionExpected(stature, tape, sex, scale);
  }
}
