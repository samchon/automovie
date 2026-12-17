import type { IHumanDivide } from "../divide/IHumanDivide";
import type { IHumanDivideReachParams } from "../divide/IHumanDivideReachParams";
import { createHumanDivideSurfaces } from "../divide/createHumanDivideSurfaces";
import { humanDivideOutside } from "../divide/humanDivideOutside";
import { HUMAN_F1_DIVIDE_ARMSCYE_MM } from "../f1-divide/HUMAN_F1_DIVIDE_ARMSCYE_MM";
import { HUMAN_F1_DIVIDE_REACH_PARAMS } from "./HUMAN_F1_DIVIDE_REACH_PARAMS";

/** Default reaches for the reference partition audit. */
export namespace AutoMovieHumanF1Divide {
  /** Radius of the measured shoulder region in millimetres. */
  export const ARMSCYE_MM = HUMAN_F1_DIVIDE_ARMSCYE_MM;

  /** Build the stored side's surfaces from the caller's anatomical landmarks. */
  export function create(
    input: IHumanDivide.IInput,
    reaches: IHumanDivideReachParams = HUMAN_F1_DIVIDE_REACH_PARAMS,
  ): IHumanDivide.ISurface[] {
    return createHumanDivideSurfaces(input, reaches);
  }

  /** Signed distance in mm past a part's active boundaries. */
  export const outside = humanDivideOutside;
}
