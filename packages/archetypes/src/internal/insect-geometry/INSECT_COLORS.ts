import type { AutoMovieArchetypeInsect } from "../../models/animals/wildlife/AutoMovieArchetypeInsect";

/** Authored colors of the honey bee, which its author may replace. */
export const INSECT_COLORS: Readonly<
  Record<AutoMovieArchetypeInsect.Colored, string>
> = {
  body: "#3a2a1c",
  abdomen: "#b8862f",
  limbs: "#3a2a1c",
  wings: "#dfe9ee",
};
