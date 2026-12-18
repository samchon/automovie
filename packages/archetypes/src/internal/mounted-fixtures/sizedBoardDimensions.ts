import type { AutoMovieArchetypeBoard } from "../../models/architecture/structure/AutoMovieArchetypeBoard";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { BOARD_SIZE_INCHES as INCHES } from "./BOARD_SIZE_INCHES";

/**
 * A kind's standard sizes as model records, each its height and width in
 * metres.
 *
 * @param names The kind's sizes, its default first.
 * @returns Each size's figures, in the given order.
 */
export function sizedBoardDimensions(
  names: readonly AutoMovieArchetypeBoard.Size[],
): Readonly<
  Partial<
    Record<
      AutoMovieArchetypeBoard.Size,
      Readonly<Partial<Record<AutoMovieArchetypeBoard.Dimension, number>>>
    >
  >
> {
  return Object.fromEntries(
    names.map((name: AutoMovieArchetypeBoard.Size) => [
      name,
      {
        height: INCHES[name][0] * AutoMovieArchetypeUnits.INCH,
        width: INCHES[name][1] * AutoMovieArchetypeUnits.INCH,
      },
    ]),
  );
}
