import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeSword } from "../../weapons/AutoMovieArchetypeSword";
import { SWORD_BANDS_DATA_DAGGER } from "./SWORD_BANDS_DATA_DAGGER";
import { SWORD_BANDS_DATA_ESTIMATE } from "./SWORD_BANDS_DATA_ESTIMATE";
import { SWORD_BANDS_DATA_KATANA } from "./SWORD_BANDS_DATA_KATANA";
import { SWORD_BANDS_DATA_KNIFE } from "./SWORD_BANDS_DATA_KNIFE";
import { SWORD_BANDS_DATA_RAPIER } from "./SWORD_BANDS_DATA_RAPIER";
import { SWORD_BANDS_DATA_SABRE } from "./SWORD_BANDS_DATA_SABRE";
import { guessSwordBandsData } from "./guessSwordBandsData";

/**
 * The band of each free dimension of a blade that its kind's read model leaves,
 * by kind, with the source it was read at; `createSword.BANDS` is this table.
 *
 * A longsword and an arming sword are each one of their maker's swords whole
 * (`SWORD_MODELS`), so they have no bands, and a sabre's mass is its pattern's.
 * The others rest on secondary sources for length and mass, and their width,
 * hilt length and point of balance are estimates: the missing measurement is a
 * museum or maker record of that kind giving the point of balance.
 */
export const SWORD_BANDS: Readonly<
  Record<
    AutoMovieArchetypeSword.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeSword.Dimension, IAutoMovieArchetypeBand>
      >
    >
  >
> = {
  longsword: {},
  armingSword: {},
  sabre: {
    bladeLength: AutoMovieArchetypeBand.metres(
      0.83,
      0.84,
      SWORD_BANDS_DATA_SABRE,
      true,
    ),
    bladeWidth: guessSwordBandsData(0.035, 0.038),
    hiltLength: guessSwordBandsData(0.13, 0.14),
    balance: guessSwordBandsData(0.12, 0.16),
  },
  katana: {
    bladeLength: AutoMovieArchetypeBand.metres(
      0.606,
      0.8,
      SWORD_BANDS_DATA_KATANA,
      true,
    ),
    bladeWidth: guessSwordBandsData(0.03, 0.032),
    hiltLength: guessSwordBandsData(0.25, 0.28),
    balance: guessSwordBandsData(0.1, 0.14),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.9,
      1.2,
      SWORD_BANDS_DATA_ESTIMATE,
      true,
    ),
  },
  rapier: {
    bladeLength: AutoMovieArchetypeBand.metres(
      1.04,
      1.04,
      SWORD_BANDS_DATA_RAPIER,
      true,
    ),
    bladeWidth: AutoMovieArchetypeBand.metres(
      0.025,
      0.025,
      SWORD_BANDS_DATA_RAPIER,
      true,
    ),
    hiltLength: guessSwordBandsData(0.15, 0.17),
    balance: guessSwordBandsData(0.08, 0.12),
    mass: AutoMovieArchetypeBand.of("kg", 1, 1, SWORD_BANDS_DATA_RAPIER, true),
  },
  dagger: {
    bladeLength: AutoMovieArchetypeBand.metres(
      0.3,
      0.36,
      SWORD_BANDS_DATA_DAGGER,
      true,
    ),
    bladeWidth: guessSwordBandsData(0.02, 0.025),
    hiltLength: guessSwordBandsData(0.14, 0.15),
    balance: guessSwordBandsData(0, 0.03),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.25,
      0.45,
      SWORD_BANDS_DATA_ESTIMATE,
      true,
    ),
  },
  knife: {
    bladeLength: AutoMovieArchetypeBand.metres(
      0.178,
      0.178,
      SWORD_BANDS_DATA_KNIFE,
      true,
    ),
    bladeWidth: guessSwordBandsData(0.03, 0.032),
    hiltLength: AutoMovieArchetypeBand.metres(
      0.1236,
      0.1236,
      SWORD_BANDS_DATA_KNIFE,
      true,
    ),
    balance: guessSwordBandsData(0, 0.02),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.32,
      0.32,
      SWORD_BANDS_DATA_KNIFE,
      true,
    ),
  },
};
