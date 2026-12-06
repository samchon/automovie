import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeSword } from "../../weapons/AutoMovieArchetypeSword";
import { SWORD_DAGGER_SOURCE } from "./SWORD_DAGGER_SOURCE";
import { SWORD_ESTIMATE_SOURCE } from "./SWORD_ESTIMATE_SOURCE";
import { SWORD_KATANA_SOURCE } from "./SWORD_KATANA_SOURCE";
import { SWORD_KNIFE_SOURCE } from "./SWORD_KNIFE_SOURCE";
import { SWORD_RAPIER_SOURCE } from "./SWORD_RAPIER_SOURCE";
import { SWORD_SABRE_SOURCE } from "./SWORD_SABRE_SOURCE";
import { estimateSwordBand } from "./estimateSwordBand";

/**
 * The band of each free dimension of a blade that its kind's read model leaves,
 * by kind, with the source it was read at; `AutoMovieArchetypeSword.BANDS` is this table.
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
      SWORD_SABRE_SOURCE,
      true,
    ),
    bladeWidth: estimateSwordBand(0.035, 0.038),
    hiltLength: estimateSwordBand(0.13, 0.14),
    balance: estimateSwordBand(0.12, 0.16),
  },
  katana: {
    bladeLength: AutoMovieArchetypeBand.metres(
      0.606,
      0.8,
      SWORD_KATANA_SOURCE,
      true,
    ),
    bladeWidth: estimateSwordBand(0.03, 0.032),
    hiltLength: estimateSwordBand(0.25, 0.28),
    balance: estimateSwordBand(0.1, 0.14),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.9,
      1.2,
      SWORD_ESTIMATE_SOURCE,
      true,
    ),
  },
  rapier: {
    bladeLength: AutoMovieArchetypeBand.metres(
      1.04,
      1.04,
      SWORD_RAPIER_SOURCE,
      true,
    ),
    bladeWidth: AutoMovieArchetypeBand.metres(
      0.025,
      0.025,
      SWORD_RAPIER_SOURCE,
      true,
    ),
    hiltLength: estimateSwordBand(0.15, 0.17),
    balance: estimateSwordBand(0.08, 0.12),
    mass: AutoMovieArchetypeBand.of("kg", 1, 1, SWORD_RAPIER_SOURCE, true),
  },
  dagger: {
    bladeLength: AutoMovieArchetypeBand.metres(
      0.3,
      0.36,
      SWORD_DAGGER_SOURCE,
      true,
    ),
    bladeWidth: estimateSwordBand(0.02, 0.025),
    hiltLength: estimateSwordBand(0.14, 0.15),
    balance: estimateSwordBand(0, 0.03),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.25,
      0.45,
      SWORD_ESTIMATE_SOURCE,
      true,
    ),
  },
  knife: {
    bladeLength: AutoMovieArchetypeBand.metres(
      0.178,
      0.178,
      SWORD_KNIFE_SOURCE,
      true,
    ),
    bladeWidth: estimateSwordBand(0.03, 0.032),
    hiltLength: AutoMovieArchetypeBand.metres(
      0.1236,
      0.1236,
      SWORD_KNIFE_SOURCE,
      true,
    ),
    balance: estimateSwordBand(0, 0.02),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.32,
      0.32,
      SWORD_KNIFE_SOURCE,
      true,
    ),
  },
};
