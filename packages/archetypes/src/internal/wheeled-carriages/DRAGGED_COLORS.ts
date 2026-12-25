import type { AutoMovieArchetypeDragged } from "../../models/vehicles/land/AutoMovieArchetypeDragged";

/** Authored colors of a dragged load's parts, which its author may replace. */
export const DRAGGED_COLORS: Readonly<Record<AutoMovieArchetypeDragged.Colored, string>> = {
  metal: "#55595f",
  wood: "#8b6a43",
};
