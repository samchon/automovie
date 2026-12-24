import type { AutoMovieArchetypeDiscus } from "../../models/sport/equipment/AutoMovieArchetypeDiscus";

/** What both discuses share: an authored hold and an authored rim. */
const SHARED = { hook: 0.09, rimDensity: 3 } as const;

/**
 * What a discus measures where its author says nothing: the least weight that the
 * rule admits, 90 mm of rim under four spread fingertips, and a steel rim three
 * times as dense as the body on average.
 */
export const DISCUS_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeDiscus.Kind,
    Readonly<Record<AutoMovieArchetypeDiscus.Shape, number>>
  >
> = {
  men: { ...SHARED, mass: 2 },
  women: { ...SHARED, mass: 1 },
};
