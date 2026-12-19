import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";

/**
 * A GLOCK's sight radius by its sights, the maker's tables: G17 Gen5 165, 164
 * and 163 mm, G19 Gen5 153, 152 and 151 mm for polymer, steel and GNS. A SIG
 * SAUER's is its model's.
 */
export const HANDGUN_SIGHTS: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeHandgun.Model,
      Readonly<
        Record<
          AutoMovieArchetypeHandgun.Sights,
          Readonly<
            Partial<Record<AutoMovieArchetypeHandgun.Dimension, number>>
          >
        >
      >
    >
  >
> = {
  g17: {
    polymer: { sightRadius: 0.165 },
    steel: { sightRadius: 0.164 },
    gns: { sightRadius: 0.163 },
  },
  g19: {
    polymer: { sightRadius: 0.153 },
    steel: { sightRadius: 0.152 },
    gns: { sightRadius: 0.151 },
  },
};
