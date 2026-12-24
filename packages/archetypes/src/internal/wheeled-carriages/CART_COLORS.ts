import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

/** Authored colors of the carriers' parts, which an author may replace. */
export const CART_COLORS: Readonly<Record<AutoMovieArchetypeCart.Colored, string>> = {
  metal: "#55595f",
  wood: "#8b6a43",
  paint: "#2f4f3f",
  cloth: "#6b2f2f",
  coachPaint: "#2f2f3f",
  glass: "#c8d6da",
  steel: "#8a8d91",
  wire: "#b9bcc0",
  rubber: "#22262b",
  handle: "#c0392b",
  tray: "#4f7f5a",
};
