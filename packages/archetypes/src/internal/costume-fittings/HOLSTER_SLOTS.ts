import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";

/**
 * The slots of the kinds that have them: a quiver at most the 50 arrows the
 * largest capacity seen claims, a dozen when none are asked, as #3485
 * places.
 */
export const HOLSTER_SLOTS: Readonly<
  Partial<
    Record<AutoMovieArchetypeHolster.Kind, AutoMovieArchetypeHolster.ISlots>
  >
> = {
  quiver: { capacity: 50, slots: 12 },
  pouch: { capacity: 20, slots: 20 },
};
