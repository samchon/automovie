import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";

/** One equid factory's profiles and how one of them is chosen. */
export interface IEquidRecipe {
  /** The producer's name, which refusals carry. */
  archetype: string;

  /** What the profiles differ by, such as `breed` or `sex`. */
  axis: "breed" | "sex";

  /** The author's choice; drawn from the seed when absent. */
  value?: string | undefined;

  /** Every profile by name, the default first. */
  profiles: Readonly<Record<string, AutoMovieArchetypeEquine.IProfile>>;
}
