import { SWORD_MODELS } from "../blade-geometry/SWORD_MODELS";
import type { IHolsterBlades } from "./IHolsterBlades";
import { fitHolsterToSword } from "./fitHolsterToSword";
import { fitHolsterToBladeKind } from "./fitHolsterToBladeKind";

/**
 * The blades of `createHolster` by kind, the default first, each made with
 * Wulflund's fit: a read sword's figures whole, or a kind's blade bands moved
 * out, provisional where the blade's are.
 */
export const HOLSTER_BLADES: Readonly<IHolsterBlades> = {
  scabbard: {
    crecy: fitHolsterToSword(
      "Crecy",
      SWORD_MODELS.longsword!.crecy!,
    ),
    regent: fitHolsterToSword(
      "Regent",
      SWORD_MODELS.longsword!.regent!,
    ),
    knight: fitHolsterToSword(
      "Knight",
      SWORD_MODELS.armingSword!.knight!,
    ),
    poitiers: fitHolsterToSword(
      "Poitiers",
      SWORD_MODELS.armingSword!.poitiers!,
    ),
    sabre: fitHolsterToBladeKind("sabre"),
    katana: fitHolsterToBladeKind("katana"),
    rapier: fitHolsterToBladeKind("rapier"),
  },
  sheath: {
    dagger: fitHolsterToBladeKind("dagger"),
    knife: fitHolsterToBladeKind("knife"),
  },
};
