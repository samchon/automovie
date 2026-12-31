import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { BOARD_SIZE_INCHES } from "./BOARD_SIZE_INCHES";

/**
 * A kind's standard sizes as model records, each its height and width in
 * metres.
 *
 * @param names The kind's sizes.
 * @returns Each size's figures, in the given order.
 */
export function sizedBoardDimensions<Name extends keyof typeof BOARD_SIZE_INCHES>(
  names: readonly Name[],
): Readonly<Record<Name, Readonly<Record<"height" | "width", number>>>> {
  return Object.fromEntries(
    names.map((name) => [
      name,
      {
        height: BOARD_SIZE_INCHES[name][0] * AutoMovieArchetypeUnits.INCH,
        width: BOARD_SIZE_INCHES[name][1] * AutoMovieArchetypeUnits.INCH,
      },
    ]),
  ) as Record<Name, Record<"height" | "width", number>>;
}
