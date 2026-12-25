import type { IHumanSkinTissue } from "./IHumanSkinTissue";

/**
 * Usual layers and blood of the skin.
 *
 * @reference Jacques 1998, "Skin Optics", Oregon Medical Laser Center News: the epidermis
 * @reference Donner and Jensen 2006, "A Spectral BSSRDF for Shading Human Skin": the blood
 */
export const HUMAN_SKIN_TISSUE: IHumanSkinTissue = {
  epidermisMm: 0.06,
  oxygenation: 0.75,
};
