import type { IDetailForm } from "../detail-forms/IDetailForm";
import { dressHasForm } from "../detail-forms/dressHasForm";
import type { IObjectPart } from "../object-parts/IObjectPart";

/**
 * Give each piece that a row names its form at high detail.
 *
 * The first row that names a piece draws it, laid out in the piece's own axes and size. A
 * piece that has a drawing already keeps it. A row that works the edges of a cut outline is
 * passed over, because a piece has no such outline.
 *
 * @param pieces The pieces, under the names that the rows know.
 * @param rows The forms of a family.
 */
export function dressPieces(
  pieces: Readonly<Record<string, IObjectPart.IPiece>>,
  rows: readonly IDetailForm.Row[],
): Record<string, IObjectPart.IPiece> {
  const fitting: readonly IDetailForm.Row[] = rows.filter(
    ([, dress]) => !dressHasForm(dress, ({ type }) => type === "edge"),
  );
  return Object.fromEntries(
    Object.entries(pieces).map(([name, piece]) => {
      const row: IDetailForm.Row | undefined =
        piece.drawing === undefined ? fitting.find(([named]) => named.test(name)) : undefined;
      return [name, row === undefined ? piece : { ...piece, drawing: row[1] }];
    }),
  );
}
