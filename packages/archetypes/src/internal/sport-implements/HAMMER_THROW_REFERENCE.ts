import type { AutoMovieArchetypeHammerThrow } from "../../models/sport/equipment/AutoMovieArchetypeHammerThrow";

/** The handle's braces, which both categories share. */
const SHARED = { handleDepth: 0.1, braceDiameter: 0.008 } as const;

/**
 * What a throwing hammer measures where its author says nothing: the greatest
 * length and the least weight that the rule admits, and a handle of authored
 * depth and brace.
 */
export const HAMMER_THROW_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeHammerThrow.Kind,
    Readonly<Record<AutoMovieArchetypeHammerThrow.Shape, number>>
  >
> = {
  men: { ...SHARED, length: 1.215, mass: 7.26 },
  women: { ...SHARED, length: 1.195, mass: 4 },
};
