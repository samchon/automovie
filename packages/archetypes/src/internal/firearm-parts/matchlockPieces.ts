import { MEASURE } from "../authored-measures/MEASURE";
import type { IMatchlockSizes } from "../firearm-geometry/IMatchlockSizes";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { rodBetween } from "../object-parts/rodBetween";
import type { IPropPieces } from "../stage-prop-parts/IPropPieces";
import { caughtBy } from "../stage-prop-parts/caughtBy";

const { plus } = MEASURE;

/**
 * A matchlock's lock on the right of the breech, the barrel's line at `y = 0`.
 *
 * The serpentine turns behind the pan with the match in its upper jaw, which rests lowered to the
 * pan and trails its cord behind. The sear catches the raised serpentine until the trigger lets
 * it go.
 *
 * @param lock Its sizes, metres and degrees.
 * @param breech The breech along `Z`, metres.
 * @param freed The last travel of the gun's `trigger` at which the sear holds, metres.
 */
export function matchlockPieces(
  lock: Readonly<IMatchlockSizes>,
  breech: IObjectPart.Measure,
  freed: number,
): IPropPieces {
  const { side, pan, arm, serpentine, cord, burn } = lock;
  const at = (x: number, y: number, z: number): IObjectPart.Point => [x, y, plus(breech, z)];
  const pivot: IObjectPart.Point = at(-side, 0, -lock.behind);
  const jaw: IObjectPart.Point = at(-side, 0.5 * serpentine, -lock.behind);
  const end: IObjectPart.Point = at(-lock.panSide - burn.side, lock.panRise + burn.up, lock.panAhead);
  const steel = { matter: "steel", on: "cock" } as const;
  // The match is a stiff cord that keeps its bend and turns with the serpentine.
  const match = { matter: "fabric", on: "cock" } as const;
  return {
    pieces: {
      pan: boxPiece([pan.width, pan.height, pan.depth], {
        matter: "steel",
        at: at(-lock.panSide, lock.panRise, lock.panAhead),
      }),
      serpentine: boxPiece([arm.width, serpentine, arm.depth], { ...steel, at: pivot }),
      match: rodBetween(cord, end, jaw, match),
      cord: rodBetween(
        cord,
        at(-side, 0.5 * serpentine - lock.sag, -lock.behind - lock.tail),
        jaw,
        match,
      ),
    },
    moves: {
      cock: {
        type: "hinge",
        at: pivot,
        turn: OBJECT_TURNS.Y_TO_NEG_X_ROLL,
        range: [0, lock.cock],
      },
    },
    sites: {
      pan: {
        at: at(-lock.panSide, lock.panRise + 0.5 * pan.height, lock.panAhead),
        turn: OBJECT_TURNS.X_TO_POS_Z,
        surface: { type: "rectangle", width: pan.depth, depth: pan.width },
        matter: "steel",
      },
      cock: { ...steel, at: jaw, surface: { type: "point" } },
      serpentine: {
        ...steel,
        at: at(-side - 0.5 * arm.width, lock.thumb - 0.5 * serpentine, -lock.behind),
        turn: OBJECT_TURNS.Y_TO_NEG_X_ROLL,
        surface: { type: "rectangle", width: 2 * lock.thumb, depth: arm.depth },
      },
      match: { ...match, at: end, surface: { type: "point" } },
    },
    couplings: [caughtBy("cock", "trigger", freed, [lock.cock])],
  };
}
