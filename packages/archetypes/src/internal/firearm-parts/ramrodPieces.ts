import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { rodPiece } from "../object-parts/rodPiece";
import type { IPropPieces } from "../stage-prop-parts/IPropPieces";

type Measure = IObjectPart.Measure;

const { less, times } = MEASURE;

/**
 * A ramrod under a barrel with the pipes that hold it. It draws out over the muzzle, toward
 * `+Z`, and is taken by the stretch ahead of its front pipe.
 *
 * @param rod Its line's height, its front end at the muzzle, its radius, its length, how far it
 *   is drawn and the length that stands ahead of the front pipe, metres.
 * @param pipe The outer radius, the bore's radius and the length of each pipe, metres.
 * @param pipes The middle of each pipe along `Z`, by the name of its piece.
 */
export function ramrodPieces(
  rod: Readonly<Record<"y" | "z" | "radius" | "length" | "travel" | "free", Measure>>,
  pipe: Readonly<Record<"radius" | "bore" | "length", Measure>>,
  pipes: Readonly<Record<string, Measure>>,
): Omit<IPropPieces, "couplings"> {
  const { y, z, radius, length } = rod;
  const steel = { matter: "steel", on: "ramrod" } as const;
  return {
    pieces: {
      ramrod: rodPiece(radius, length, {
        ...steel,
        at: [0, y, less(z, times(0.5, length))],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      }),
      ...Object.fromEntries(
        Object.entries(pipes).map(([name, middle]) => [
          name,
          rodPiece(pipe.radius, pipe.length, {
            matter: "steel",
            bore: pipe.bore,
            at: [0, y, middle],
            turn: OBJECT_TURNS.Y_TO_POS_Z,
          }),
        ]),
      ),
    },
    moves: {
      ramrod: {
        type: "slide",
        at: [0, y, z],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        range: [0, rod.travel],
      },
    },
    sites: {
      ramrod: bodyGrip([0, y, less(z, times(0.5, rod.free))], "z-y", rod.free, radius, steel),
    },
  };
}
