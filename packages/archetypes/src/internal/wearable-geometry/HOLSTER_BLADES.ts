import { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import type { IHolsterBlades } from "./IHolsterBlades";
import { fitHolsterToSword } from "./fitHolsterToSword";

/**
 * The fit of a scabbard or a sheath to each blade.
 *
 * What a blade's source does not give, its carrier's author states. The sabre's
 * and the katana's lengths are ranges and stand in `HOLSTER_BLADE_BANDS`.
 *
 * @reference [Wikipedia, Rapier](https://en.wikipedia.org/wiki/Rapier): a blade of
 *   104 cm and a width of 2.5 cm on average.
 * @reference [Wikipedia, Rondel dagger](https://en.wikipedia.org/wiki/Rondel_dagger):
 *   a blade of 12 in or more.
 * @reference [Wikipedia, Ka-Bar](https://en.wikipedia.org/wiki/Ka-Bar): a blade of
 *   7 in.
 */
export const HOLSTER_BLADES: Readonly<IHolsterBlades> = {
  scabbard: {
    crecy: fitHolsterToSword(AutoMovieArchetypeSword.MODELS.longsword!.crecy!),
    regent: fitHolsterToSword(AutoMovieArchetypeSword.MODELS.longsword!.regent!),
    knight: fitHolsterToSword(AutoMovieArchetypeSword.MODELS.armingSword!.knight!),
    poitiers: fitHolsterToSword(AutoMovieArchetypeSword.MODELS.armingSword!.poitiers!),
    sabre: {},
    katana: {},
    rapier: fitHolsterToSword({ bladeLength: 1.04, bladeWidth: 0.025 }),
  },
  sheath: {
    dagger: fitHolsterToSword({
      bladeLength: 0.3048,
    }),
    knife: fitHolsterToSword({
      bladeLength: 0.1778,
    }),
  },
};
