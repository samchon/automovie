import type { AutoMovieArchetypeBar } from "../../models/architecture/structure/AutoMovieArchetypeBar";

/**
 * Each kind's walls with the least length each takes, metres, the default
 * first: 2010 ADA Standards 604.5, the rear wall bar "at least 36 in (915
 * mm)" and the side wall bar "at least 42 in (1065 mm)" long; the other bars
 * have none.
 */
export const BAR_WALLS: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeBar.Kind,
      Readonly<
        Record<
          AutoMovieArchetypeBar.Wall,
          Readonly<Partial<Record<AutoMovieArchetypeBar.Dimension, number>>>
        >
      >
    >
  >
> = {
  grab: { rear: { length: 0.915 }, side: { length: 1.065 } },
};
