import type { ICellDress } from "./ICellDress";
import type { IDetailForm } from "./IDetailForm";
import { block } from "./block";
import { bodies } from "./bodies";

/**
 * A sheet with pressed ribs along it on both faces, and upright seams where its plates meet.
 * A design choice.
 *
 * @param axis The axis through its thickness.
 * @param ribs From where to where each rib runs up the sheet.
 * @param seams Places of the seams along it.
 */
export function ribbed(
  axis: "x" | "z",
  ribs: readonly ICellDress.Span[],
  seams: readonly number[] = [],
): IDetailForm.Dress {
  const all = [-0.5, 0.5] as const;
  const sheet = [
    [-0.5, 0.12],
    [0.5, -0.12],
  ] as const;
  const seam = [
    [-0.5, 0.05],
    [0.5, -0.05],
  ] as const;
  const lay = (
    thick: ICellDress.Span,
    up: ICellDress.Span,
    along: ICellDress.Span,
  ): ICellDress.IBody =>
    axis === "x"
      ? block([thick, up, along], "z")
      : block([along, up, thick], "x");
  return bodies(
    lay(sheet, all, all),
    ...ribs.map((up) => lay(all, up, all)),
    ...seams.map((at) => lay(seam, [-0.48, 0.48], [[at, -0.15], [at, 0.15]])),
  );
}
