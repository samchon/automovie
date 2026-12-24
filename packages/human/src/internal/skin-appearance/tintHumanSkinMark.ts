import type { IAutoMovieHumanPigmentation } from "@automovie/interface";

import type { IHumanSkinMarkLayer } from "../skin-marks/IHumanSkinMarkLayer";
import { changeHumanSkinPigment } from "./changeHumanSkinPigment";
import { humanSkinReflectance } from "./humanSkinReflectance";

/**
 * Linear RGB that a full mark multiplies the ordinary skin's albedo by.
 *
 * A change of pigments gives the ratio of the skin's albedo with and without it,
 * so the same mark is faint on dark skin and plain on fair skin. A mark that
 * takes pigment away has a ratio above one.
 *
 * @param ink The ratio itself or a change of pigments.
 * @param pigmentation The authored pigments; omitted, those of a fair reference.
 */
export function tintHumanSkinMark(
  ink: IHumanSkinMarkLayer["ink"],
  pigmentation: Pick<IAutoMovieHumanPigmentation, "melanin" | "eumelaninShare" | "haemoglobin"> = REFERENCE,
): readonly [number, number, number] {
  if (!("melanin" in ink)) return ink;
  function reflect(
    { melanin, eumelaninShare, haemoglobin }: typeof pigmentation,
  ): readonly [number, number, number] {
    return humanSkinReflectance(melanin, eumelaninShare, haemoglobin).rgb;
  }
  const own: readonly [number, number, number] = reflect(pigmentation);
  const marked: readonly [number, number, number] = reflect(
    changeHumanSkinPigment(pigmentation, ink),
  );
  return [marked[0] / own[0], marked[1] / own[1], marked[2] / own[2]];
}

/** ESTIMATE: pigments behind the prepared skin colour, which declares none. */
const REFERENCE: Pick<IAutoMovieHumanPigmentation, "melanin" | "eumelaninShare" | "haemoglobin"> = {
  melanin: 0.05,
  eumelaninShare: 0.6,
  haemoglobin: 0.02,
};
