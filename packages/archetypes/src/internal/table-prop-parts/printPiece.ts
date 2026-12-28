import type { IAutoMovieModelDeclaration, IAutoMovieModelOutlinePoint } from "@automovie/interface";

import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";

/** Thickness of a print, half of which stands off the face so that it shows, metres. */
const PRINT: number = 0.00002;

/**
 * How a print's own `+Z` turns out of each side of a thing. On the top its `+Y` is the thing's
 * `-Z`, on the underside `+Z`, and on the other sides it stays up.
 */
const SIDES = {
  top: OBJECT_TURNS.Y_TO_NEG_Z,
  underside: OBJECT_TURNS.Y_TO_POS_Z,
  front: OBJECT_TURNS.IDENTITY,
  back: OBJECT_TURNS.TURN_180_Y,
  left: [0, Math.SQRT1_2, 0, Math.SQRT1_2],
  right: OBJECT_TURNS.X_TO_POS_Z,
} as const;

/**
 * A flat print on one side of a thing, such as a pip or a suit, without mass and contact.
 *
 * @param side The side it is on, `front` toward `+Z` and `left` toward `+X`.
 * @param at The middle of the print on that side.
 * @param outline Its corners and arcs about that middle, counterclockwise, metres.
 * @param color Its color as `#rrggbb`.
 */
export function printPiece(
  side: "top" | "underside" | "front" | "back" | "left" | "right",
  at: IObjectPart.Point,
  outline: readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, string>[],
  color: string,
): IObjectPart.IPiece {
  return {
    drawn: true,
    matter: "paper",
    color,
    volume: 0,
    shape: { type: "extrusion", outer: outline, depth: PRINT },
    at,
    turn: SIDES[side],
  };
}
