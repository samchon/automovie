import type { AutoMovieArchetypeCymbal } from "../../models/music/AutoMovieArchetypeCymbal";

/** The colours of a cymbal's bronze, its felt and its stand. */
export const CYMBAL_COLORS: Readonly<
  Record<AutoMovieArchetypeCymbal.Colored, string>
> = {
  plate: "#c89439",
  felt: "#d9d4c4",
  stand: "#8c969c",
};
