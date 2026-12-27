import type { IHumanSkinPigmentChange } from "../skin-marks/IHumanSkinPigmentChange";
import { HUMAN_USUAL_PIGMENTS } from "./HUMAN_USUAL_PIGMENTS";
import type { HumanSkinPigments } from "./HumanSkinPigments";
import { changeHumanSkinPigment } from "./changeHumanSkinPigment";
import { humanSkinReflectance } from "./humanSkinReflectance";
import { resolveHumanSkinTissue } from "./resolveHumanSkinTissue";

/**
 * Linear RGB that a full mark multiplies the ordinary skin's albedo by.
 *
 * It is the ratio of the skin's albedo with and without the change of its pigments,
 * so the same mark is faint on dark skin and plain on fair skin. A mark that
 * takes pigment away has a ratio above one.
 *
 * @param ink What the mark does to the pigments.
 * @param pigmentation The authored pigments; omitted, the usual ones.
 */
export function tintHumanSkinMark(
  ink: IHumanSkinPigmentChange,
  pigmentation: HumanSkinPigments = HUMAN_USUAL_PIGMENTS,
): readonly [number, number, number] {
  function reflect(
    { melanin, eumelaninShare, haemoglobin }: Parameters<typeof changeHumanSkinPigment>[0],
  ): readonly [number, number, number] {
    return humanSkinReflectance(
      melanin,
      eumelaninShare,
      haemoglobin,
      resolveHumanSkinTissue(pigmentation),
    ).rgb;
  }
  const own: readonly [number, number, number] = reflect(pigmentation);
  const marked: readonly [number, number, number] = reflect(
    changeHumanSkinPigment(pigmentation, ink),
  );
  return [marked[0] / own[0], marked[1] / own[1], marked[2] / own[2]];
}
