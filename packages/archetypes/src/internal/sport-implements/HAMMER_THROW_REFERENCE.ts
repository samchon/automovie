import type { AutoMovieArchetypeHammerThrow } from "../../models/sport/equipment/AutoMovieArchetypeHammerThrow";
import { HAMMER_THROW_SHAPE } from "./HAMMER_THROW_SHAPE";

/**
 * What a throwing hammer measures where its author says nothing: the greatest
 * length and the least weight that the rule admits, and a handle of estimated
 * depth and brace.
 */
export const HAMMER_THROW_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeHammerThrow.Kind,
    Readonly<Record<AutoMovieArchetypeHammerThrow.Shape, number>>
  >
> = {
  men: { ...HAMMER_THROW_SHAPE, length: 1.215, mass: 7.26 },
  women: { ...HAMMER_THROW_SHAPE, length: 1.195, mass: 4 },
};
