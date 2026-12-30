import type { IAutoMovieModelCoupling, IAutoMovieModelDeclaration } from "@automovie/interface";

/**
 * A catch that holds a move of a part at one of its values while a release lies in a range.
 *
 * It takes at that value alone, so the move is free anywhere else and is held again once it
 * comes back.
 *
 * @param held The move that is held.
 * @param at Its value there.
 * @param by The move or channel that decides, and its range while the catch holds.
 */
export function heldAt(
  held: string,
  at: IAutoMovieModelDeclaration.IBind<number, string>,
  by: { readonly of: string; readonly least: number; readonly most: IAutoMovieModelDeclaration.IBind<number, string> },
): IAutoMovieModelDeclaration.INode<IAutoMovieModelCoupling, string> {
  const place = { least: at, most: at } as const;
  return {
    type: "sum",
    id: `${by.of}Catch`,
    terms: [{ coordinate: { of: held }, factor: 1 }],
    range: place,
    while: [
      { coordinate: { of: held }, range: place },
      { coordinate: { of: by.of }, range: { least: by.least, most: by.most } },
    ],
  };
}
