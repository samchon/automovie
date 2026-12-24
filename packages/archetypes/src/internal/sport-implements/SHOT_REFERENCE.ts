import type { AutoMovieArchetypeShot } from "../../models/sport/equipment/AutoMovieArchetypeShot";

/** What a shot weighs where its author says nothing, kilograms: the least that the rule admits. */
export const SHOT_REFERENCE: Readonly<
  Record<AutoMovieArchetypeShot.Kind, Readonly<Record<"mass", number>>>
> = {
  men: { mass: 7.26 },
  women: { mass: 4 },
};
