import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";

/** Authored colors that a cello and a violin share; none was matched to a product. */
export const BOWED_COLORS: Readonly<
  Record<AutoMovieArchetypeCello.BowedColored, string>
> = {
  back: "#8a3d12",
  rib: "#74310d",
  belly: "#a34e1a",
  board: "#17110d",
  bridge: "#d8b98a",
  string: "#d8dbe0",
};
