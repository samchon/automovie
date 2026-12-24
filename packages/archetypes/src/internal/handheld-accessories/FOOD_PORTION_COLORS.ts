import type { AutoMovieArchetypeFoodPortion } from "../../models/props/household/AutoMovieArchetypeFoodPortion";

/** The colour of each kind where its author states none. */
export const FOOD_PORTION_COLORS: Readonly<
  Record<AutoMovieArchetypeFoodPortion.Kind, string>
> = { steak: "#7a3b2a", piece: "#7a3b2a", morsel: "#e8d9b0" };
