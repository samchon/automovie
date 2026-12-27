import type { AutoMovieArchetypeBar } from "../../models/architecture/structure/AutoMovieArchetypeBar";

/**
 * What holds a bar where its author says nothing, metres: a grab bar's gap to
 * its wall, the 1-1/2 in (38 mm) of 2010 ADA Standards 609.3, and the estimated
 * diameter of a high bar's or a rail's posts.
 */
export const BAR_REFERENCE = {
  gap: 0.038,
  post: 0.05,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeBar.Dimension, number>>
>;
