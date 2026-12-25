import type { AutoMovieArchetypeBird } from "../../models/animals/wildlife/AutoMovieArchetypeBird";

/** Authored colors of the pigeon, which its author may replace. */
export const BIRD_COLORS: Readonly<
  Record<AutoMovieArchetypeBird.Colored, string>
> = {
  plumage: "#8f949e",
  hood: "#5f6774",
  primaries: "#4a4f58",
  bill: "#3b3936",
  legs: "#b5605a",
};
