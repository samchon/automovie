import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";

/** Authored colors of a cello bow; none was matched to a product. */
export const CELLO_BOW_COLORS: Readonly<
  Record<AutoMovieArchetypeCello.BowColored, string>
> = {
  stick: "#4a1f0c",
  screw: "#b9bcc2",
  winding: "#2b2b2e",
  hair: "#e8e4d6",
  frog: "#17110d",
  tip: "#e9e9ec",
};
