import "../../core";
import type { AutoMovieArchetypeHolster } from "../../weapons/AutoMovieArchetypeHolster";
import { AutoMovieArchetypeSword } from "../../weapons/AutoMovieArchetypeSword";
import { madeToHolsterBladesData } from "./madeToHolsterBladesData";
import { madeForHolsterBladesData } from "./madeForHolsterBladesData";

/**
 * The blades of `createHolster` by kind, the default first, each made with
 * Wulflund's fit: a read sword's figures whole, or a kind's blade bands moved
 * out, provisional where the blade's are.
 */
export const HOLSTER_BLADES: Readonly<IHolsterBlades> = {
  scabbard: {
    crecy: madeToHolsterBladesData(
      "Crecy",
      AutoMovieArchetypeSword.MODELS.longsword!.crecy!,
    ),
    regent: madeToHolsterBladesData(
      "Regent",
      AutoMovieArchetypeSword.MODELS.longsword!.regent!,
    ),
    knight: madeToHolsterBladesData(
      "Knight",
      AutoMovieArchetypeSword.MODELS.armingSword!.knight!,
    ),
    poitiers: madeToHolsterBladesData(
      "Poitiers",
      AutoMovieArchetypeSword.MODELS.armingSword!.poitiers!,
    ),
    sabre: madeForHolsterBladesData("sabre"),
    katana: madeForHolsterBladesData("katana"),
    rapier: madeForHolsterBladesData("rapier"),
  },
  sheath: {
    dagger: madeForHolsterBladesData("dagger"),
    knife: madeForHolsterBladesData("knife"),
  },
};

interface IHolsterBlades {
  scabbard: Readonly<
    Record<
      AutoMovieArchetypeHolster.ScabbardBlade,
      AutoMovieArchetypeHolster.Fitted
    >
  >;
  sheath: Readonly<
    Record<
      AutoMovieArchetypeHolster.SheathBlade,
      AutoMovieArchetypeHolster.Fitted
    >
  >;
}
