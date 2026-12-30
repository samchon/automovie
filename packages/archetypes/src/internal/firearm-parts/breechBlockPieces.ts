import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { rodPiece } from "../object-parts/rodPiece";
import type { ILongGunLockSizesBreech } from "../stage-mechanisms/ILongGunLockSizesBreech";
import type { IPropPieces } from "../stage-prop-parts/IPropPieces";

const { less, times, plus } = MEASURE;

/**
 * The block that closes a breech-loader's barrel and runs back in the receiver, which opens the
 * ejection port in its right wall.
 *
 * @param breech The barrel's rear end along `Z`, metres.
 * @param drive The move that draws it. Absent, it moves by itself.
 */
export function breechBlockPieces(
  { radius, port, body }: ILongGunLockSizesBreech,
  breech: IObjectPart.Measure,
  drive?: string,
): IPropPieces {
  const steel = { matter: "steel", on: "action" } as const;
  return {
    pieces: {
      "breech-block": rodPiece(radius, plus(port, body), {
        ...steel,
        at: [0, 0, less(breech, times(0.5, plus(port, body)))],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      }),
    },
    moves: {
      action: {
        type: "slide",
        at: [0, 0, breech],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        range: [0, port],
        ...(drive !== undefined ? { drive: "follower" } : {}),
      },
    },
    sites: {
      // The flank that is seen through the closed port.
      action: {
        ...steel,
        at: [times(-1, radius), 0, less(breech, times(0.5, port))],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        surface: { type: "rectangle", width: port, depth: times(2, radius) },
      },
    },
    couplings:
      drive === undefined
        ? []
        : [
            {
              type: "stroke",
              id: "actionStroke",
              leader: { of: drive },
              follower: { of: "action" },
            },
          ],
  };
}
