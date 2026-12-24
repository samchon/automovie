import type { AutoMovieArchetypeDiscus } from "../../models/sport/equipment/AutoMovieArchetypeDiscus";
import { DISCUS_SHAPE } from "./DISCUS_SHAPE";

/**
 * What a discus measures where its author says nothing: the least weight that the
 * rule admits on the shape that both share.
 */
export const DISCUS_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeDiscus.Kind,
    Readonly<Record<AutoMovieArchetypeDiscus.Shape, number>>
  >
> = {
  men: { ...DISCUS_SHAPE, mass: 2 },
  women: { ...DISCUS_SHAPE, mass: 1 },
};
