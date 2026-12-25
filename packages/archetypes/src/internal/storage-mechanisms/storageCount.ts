import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";

/**
 * How many equal drawers or shelves share the height: the author's count, else
 * that of the form. A form with neither has none.
 */
export function storageCount(
  form: Readonly<AutoMovieArchetypeStorage.IForm>,
  stated: Readonly<{ drawers?: number; shelves?: number }>,
): number {
  if (form.front === "drawers") return stated.drawers ?? form.drawers;
  return form.shelves === "hat" ? 0 : (stated.shelves ?? form.shelves);
}
