import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";

/**
 * Each kind's published swords, every figure of a model from the same sword.
 *
 * A hilt's length is the sword's overall length less its blade's. The sabre's
 * two models fix only its weight.
 *
 * @reference Albion Swords, The Crecy (Oakeshott XVIa),
 *   https://albion-swords.com/product/the-crecy/: 113.7 cm overall, a 90 cm
 *   blade 5 cm wide, 1.39 kg, balance 10.16 cm.
 * @reference Albion Swords, The Regent (Oakeshott XVIIIb),
 *   https://albion-swords.com/product/the-regent/: 122 cm overall, a 94 cm
 *   blade 5 cm wide, 1.59 kg, balance 13 cm.
 * @reference Albion Swords, The Knight (Oakeshott XII),
 *   https://albion-swords.com/product/the-knight/: 96.8 cm overall, an 80 cm
 *   blade 5.24 cm wide, 1.2 kg, balance 11.43 cm.
 * @reference Albion Swords, The Poitiers (Oakeshott XV),
 *   https://albion-swords.com/product/the-poitiers/: 94.77 cm overall, a 77.79
 *   cm blade 5.56 cm wide, 1.19 kg, balance 8.57 cm.
 * @reference Wikipedia, Pattern 1796 light cavalry sabre,
 *   https://en.wikipedia.org/wiki/Pattern_1796_light_cavalry_sabre: the
 *   officer's 0.83 kg and the trooper's 0.96 kg, from a secondary source.
 */
export const SWORD_MODELS = {
  longsword: {
    crecy: {
      bladeLength: 0.9,
      bladeWidth: 0.05,
      hiltLength: 1.137 - 0.9,
      balance: 0.1016,
      mass: 1.39,
    },
    regent: {
      bladeLength: 0.94,
      bladeWidth: 0.05,
      hiltLength: 1.22 - 0.94,
      balance: 0.13,
      mass: 1.59,
    },
  },
  armingSword: {
    knight: {
      bladeLength: 0.8,
      bladeWidth: 0.0524,
      hiltLength: 0.968 - 0.8,
      balance: 0.1143,
      mass: 1.2,
    },
    poitiers: {
      bladeLength: 0.7779,
      bladeWidth: 0.0556,
      hiltLength: 0.9477 - 0.7779,
      balance: 0.0857,
      mass: 1.19,
    },
  },
  sabre: {
    officer: { mass: 0.83 },
    trooper: { mass: 0.96 },
  },
} satisfies Readonly<
  Partial<
    Record<
      AutoMovieArchetypeSword.Kind,
      Readonly<
        Record<string, Readonly<Partial<Record<AutoMovieArchetypeSword.Dimension, number>>>>
      >
    >
  >
>;
