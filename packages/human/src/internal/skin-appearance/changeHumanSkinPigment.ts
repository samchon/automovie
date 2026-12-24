import type { IAutoMovieHumanPigmentation } from "@automovie/interface";

import type { IHumanSkinPigmentChange } from "../skin-marks/IHumanSkinPigmentChange";

/**
 * Pigments of skin that a mark covers in full. Each fraction stops at the public limits,
 * and the eumelanin share is kept.
 *
 * @param own Pigments of the skin where the mark lies.
 * @param change What the mark does to them.
 */
export function changeHumanSkinPigment(
  own: Pick<IAutoMovieHumanPigmentation, "melanin" | "eumelaninShare" | "haemoglobin">,
  { melanin, haemoglobin }: IHumanSkinPigmentChange,
): Pick<IAutoMovieHumanPigmentation, "melanin" | "eumelaninShare" | "haemoglobin"> {
  return {
    melanin: Math.min(
      0.5,
      Math.max(0, melanin.scale * own.melanin + melanin.add),
    ),
    eumelaninShare: own.eumelaninShare,
    haemoglobin: Math.min(
      0.32,
      Math.max(
        0.001,
        haemoglobin.scale * own.haemoglobin + haemoglobin.add,
      ),
    ),
  };
}
