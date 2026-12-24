import type { AutoMovieArchetypeGuitar } from "../../models/music/AutoMovieArchetypeGuitar";

/** Authored colors of a guitar; none was matched to a product. */
export const GUITAR_COLORS: Readonly<
  Record<AutoMovieArchetypeGuitar.Colored, string>
> = {
  side: "#4b2617",
  top: "#d9a860",
  neck: "#8a5a2b",
  board: "#1f1a17",
  bone: "#eee6d2",
  metal: "#c8c9cc",
};
