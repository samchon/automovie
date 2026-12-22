import { SWORD_MODELS } from "../blade-geometry/SWORD_MODELS";
import type { IHolsterBlades } from "./IHolsterBlades";
import { fitHolsterToSword } from "./fitHolsterToSword";

/**
 * The fit of a scabbard or a sheath to each blade.
 *
 * A blade whose sword has no read measurements stays empty, and its carrier's
 * length and width are the author's.
 */
export const HOLSTER_BLADES: Readonly<IHolsterBlades> = {
  scabbard: {
    crecy: fitHolsterToSword(SWORD_MODELS.longsword!.crecy!),
    regent: fitHolsterToSword(SWORD_MODELS.longsword!.regent!),
    knight: fitHolsterToSword(SWORD_MODELS.armingSword!.knight!),
    poitiers: fitHolsterToSword(SWORD_MODELS.armingSword!.poitiers!),
    sabre: {},
    katana: {},
    rapier: {},
  },
  sheath: {
    dagger: {},
    knife: {},
  },
};
