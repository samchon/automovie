import "../../core";
import { AutoMovieArchetypeSword } from "../../weapons/AutoMovieArchetypeSword";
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
      AutoMovieArchetypeSword.MODELS.longsword!.crecy!,
    ),
    regent: fitHolsterToSword(
      "Regent",
      AutoMovieArchetypeSword.MODELS.longsword!.regent!,
    ),
    knight: fitHolsterToSword(
      "Knight",
      AutoMovieArchetypeSword.MODELS.armingSword!.knight!,
    ),
    poitiers: fitHolsterToSword(
      "Poitiers",
      AutoMovieArchetypeSword.MODELS.armingSword!.poitiers!,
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
