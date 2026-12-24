import type { AutoMovieArchetypeCloth } from "../../models/props/household/AutoMovieArchetypeCloth";

/** Each cloth's color where its author states none. */
export const CLOTH_COLORS: Readonly<
  Record<AutoMovieArchetypeCloth.IParams["model"], string>
> = { towel: "#d9ccb4", sheet: "#e9edf2", flag: "#b8322a" };
