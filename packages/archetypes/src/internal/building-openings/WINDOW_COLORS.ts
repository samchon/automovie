import type { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";

/** Authored colors of a window; none was matched to a product. */
export const WINDOW_COLORS: Readonly<
  Record<AutoMovieArchetypeWindow.Colored, string>
> = {
  frame: "#d8d2c4",
  glass: "#a9c8d8",
  handle: "#55595f",
};
