import type { IDetailForm } from "../detail-forms/IDetailForm";

/**
 * The form that draws one piece of a thing in high detail.
 *
 * @param rows The forms of its family.
 * @param piece Name of the piece.
 * @returns Its form; none where the piece is drawn as it is.
 */
export function dressOf(
  rows: readonly IDetailForm.Row[] | undefined,
  piece: string,
): IDetailForm.Dress | undefined {
  return rows?.find(([names]) => names.test(piece))?.[1];
}
