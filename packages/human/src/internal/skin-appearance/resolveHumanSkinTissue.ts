import { HUMAN_SKIN_TISSUE } from "./HUMAN_SKIN_TISSUE";
import type { HumanSkinPigments } from "./HumanSkinPigments";
import type { IHumanSkinTissue } from "./IHumanSkinTissue";

/** Layers and blood of a person's skin. What the person does not state is usual. */
export function resolveHumanSkinTissue(
  { epidermisMm, oxygenation }: Pick<HumanSkinPigments, "epidermisMm" | "oxygenation">,
): IHumanSkinTissue {
  return {
    epidermisMm: epidermisMm ?? HUMAN_SKIN_TISSUE.epidermisMm,
    oxygenation: oxygenation ?? HUMAN_SKIN_TISSUE.oxygenation,
  };
}
