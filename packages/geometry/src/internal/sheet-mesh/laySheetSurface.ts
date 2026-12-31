import type { ILaidSheetSurface } from "./ILaidSheetSurface";
import type { ISheetForm } from "./ISheetForm";
import { joinSheets } from "./joinSheets";
import { layFlatSheet } from "./layFlatSheet";

/**
 * Lay flat sheet forms as a single triangulated 3D surface. On one panel `cell` targets
 * thread spacing and diagonals can be longer. For a measured triangle diameter use
 * `layHeldSheet(forms, cell, [], "diameter")`.
 *
 * A single form is gridded directly in its middle plane; multiple forms are welded and
 * stitched edge-to-edge into one oriented manifold mesh.
 *
 * @returns `null` when `forms` is empty or multiple pieces fail to stitch into one manifold.
 */
export function laySheetSurface(
  forms: readonly ISheetForm[],
  cell: number,
): ILaidSheetSurface | null {
  if (forms.length === 0) return null;
  if (forms.length === 1) return layFlatSheet(forms[0]!, cell);
  return joinSheets(forms, cell);
}
