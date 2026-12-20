import { SWORD_MODELS } from "../blade-geometry/SWORD_MODELS";
import type { IHolsterBlades } from "./IHolsterBlades";
import { fitHolsterToSword } from "./fitHolsterToSword";

/**
 * Cited blade-carrier bands by kind, built with Wulflund's fit on primary
 * maker sword measurements. Blade profiles without non-provisional sword bands
 * leave length and width empty and require explicit measurements.
 */
export const HOLSTER_BLADES: Readonly<IHolsterBlades> = {
  scabbard: {
    crecy: fitHolsterToSword("Crecy", SWORD_MODELS.longsword!.crecy!),
    regent: fitHolsterToSword("Regent", SWORD_MODELS.longsword!.regent!),
    knight: fitHolsterToSword("Knight", SWORD_MODELS.armingSword!.knight!),
    poitiers: fitHolsterToSword(
      "Poitiers",
      SWORD_MODELS.armingSword!.poitiers!,
    ),
    sabre: {},
    katana: {},
    rapier: {},
  },
  sheath: {
    dagger: {},
    knife: {},
  },
};
