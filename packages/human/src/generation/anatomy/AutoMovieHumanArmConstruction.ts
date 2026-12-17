import type { IAutoMovieHumanHandMeasures } from "@automovie/interface";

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
   * millimetres: lines in `[1, stature, hand tape]`.
   *
   * @param stature Stature, mm.
   * @param tape Hand tape, mm.
   * @param scale Calibration millimetres per world millimetre.
   * @returns The hand's measures.
   */
  export function expected(
    stature: number,
    tape: number,
    scale: number,
  ): IAutoMovieHumanHandMeasures {
    return humanArmConstructionExpected(stature, tape, scale);
  }
}
