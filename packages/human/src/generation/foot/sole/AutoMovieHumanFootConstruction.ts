import type {
  IAutoMovieHumanFootBones,
  IAutoMovieHumanFootConstruction,
  IAutoMovieHumanFootFrame,
} from "@automovie/interface";

import { humanFootConstructionBones } from "../../../internal/foot/foot-construction/humanFootConstructionBones";
import { humanFootConstructionExpected } from "../../../internal/foot/foot-construction/humanFootConstructionExpected";
import { humanFootConstructionOwns } from "../../../internal/foot/foot-construction/humanFootConstructionOwns";

/**
 * What the foot's construction owns, its anatomical centres before any skin,
 * and the dimensions it assumes for a person whose feet are not measured.
 *
 * Both feet come from foot length, foot breadth and lateral malleolus height
 * by one construction in the left foot's frame and a declared reflection
 * ({@link AutoMovieHumanFootReflection}). The ankle centre stands at the
 * origin here.
 */
export namespace AutoMovieHumanFootConstruction {
  /**
   * Both sides' anatomical centres, in the frame the chains are built in.
   *
   * @param inputs Dimensions in calibration millimetres.
   */
  export function bones(
    inputs: IAutoMovieHumanFootConstruction.IInputs,
  ): Record<"left" | "right", IAutoMovieHumanFootBones.IBones> {
    return humanFootConstructionBones(inputs);
  }

  /**
   * Dimensions of a person whose feet are not measured: ANSUR II's women's and
   * men's foot length over stature, breadth over length and lateral malleolus
   * line, mixed by the masculine-feminine control (+1 feminine, -1 masculine).
   *
   * @param stature Stature in world millimetres.
   * @param sex Masculine-feminine control.
   * @param scale Calibration millimetres per world millimetre.
   */
  export function expected(
    stature: number,
    sex: number,
    scale: number,
  ): IAutoMovieHumanFootFrame.IDimensions {
    return humanFootConstructionExpected(stature, sex, scale);
  }

  /** Whether a chain belongs to a foot. */
  export function owns(name: string): boolean {
    return humanFootConstructionOwns(name);
  }
}
