import type { AutoMovieHumanF1Divide } from "../../../generation/f1/AutoMovieHumanF1Divide";
import type { IHumanDivideReachParams } from "../divide/IHumanDivideReachParams";
import { createHumanDivideSurfaces } from "../divide/createHumanDivideSurfaces";
import { HUMAN_F1_DIVIDE_REACH_PARAMS } from "../f1/HUMAN_F1_DIVIDE_REACH_PARAMS";

/**
 * Every dividing surface of the stored side, bound to F1's default reach preset
 * unless overridden.
 */
export function humanF1DivideCreate(
  input: AutoMovieHumanF1Divide.IInput,
  reaches: IHumanDivideReachParams = HUMAN_F1_DIVIDE_REACH_PARAMS,
): AutoMovieHumanF1Divide.ISurface[] {
  return createHumanDivideSurfaces(input, reaches);
}
