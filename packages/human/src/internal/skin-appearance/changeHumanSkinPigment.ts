import type { IAutoMovieHumanPigmentation } from "@automovie/interface";

import type { IHumanSkinPigmentChange } from "../skin-marks/IHumanSkinPigmentChange";
import { HUMAN_PIGMENT_RANGES } from "./HUMAN_PIGMENT_RANGES";

const { melanin: MELANIN, haemoglobin: BLOOD }: typeof HUMAN_PIGMENT_RANGES = HUMAN_PIGMENT_RANGES;

/**
 * Pigments of skin that a mark covers in full. Each fraction stops at the public limits,
 * and the eumelanin share is kept. A channel the mark leaves unchanged
 * retains its regional value, which can extend beyond the ordinary skin range.
 *
 * @param own Pigments of the skin where the mark lies.
 * @param change What the mark does to them.
 */
export function changeHumanSkinPigment(
  own: Pick<IAutoMovieHumanPigmentation, "melanin" | "eumelaninShare" | "haemoglobin">,
  { melanin, haemoglobin }: IHumanSkinPigmentChange,
): Pick<IAutoMovieHumanPigmentation, "melanin" | "eumelaninShare" | "haemoglobin"> {
  return {
    melanin: melanin.scale === 1 && melanin.add === 0
      ? own.melanin
      : Math.min(
          MELANIN[1],
          Math.max(MELANIN[0], melanin.scale * own.melanin + melanin.add),
        ),
    eumelaninShare: own.eumelaninShare,
    haemoglobin: haemoglobin.scale === 1 && haemoglobin.add === 0
      ? own.haemoglobin
      : Math.min(
          BLOOD[1],
          Math.max(
            BLOOD[0],
            haemoglobin.scale * own.haemoglobin + haemoglobin.add,
          ),
        ),
  };
}
