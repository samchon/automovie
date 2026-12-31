import { MEASURE } from "../authored-measures/MEASURE";
import type { IMatchlockSizes } from "../firearm-geometry/IMatchlockSizes";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { rodBetween } from "../object-parts/rodBetween";
import type { IPropPieces } from "../stage-prop-parts/IPropPieces";
import { caughtUntil } from "../rig-ties/caughtUntil";

const { plus, less, times } = MEASURE;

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
  freed: IObjectPart.Measure,
): IPropPieces {
  const { side, pan, arm, serpentine, cord, burn } = lock;
  const at = (x: IObjectPart.Measure, y: IObjectPart.Measure, z: IObjectPart.Measure): IObjectPart.Point => [x, y, plus(breech, z)];
  const pivot: IObjectPart.Point = at(times(-1, side), 0, times(-1, lock.behind));
  const jaw: IObjectPart.Point = at(times(-1, side), times(0.5, serpentine), times(-1, lock.behind));
  const end: IObjectPart.Point = at(less(times(-1, lock.panSide), burn.side), plus(lock.panRise, burn.up), lock.panAhead);
  const steel = { matter: "steel", on: "cock" } as const;
  const match = { matter: "fabric", on: "cock" } as const;
  return {
    pieces: {
      pan: boxPiece([pan.width, pan.height, pan.depth], {
        matter: "steel",
        at: at(times(-1, lock.panSide), lock.panRise, lock.panAhead),
      }),
      serpentine: boxPiece([arm.width, serpentine, arm.depth], { ...steel, at: pivot }),
      match: rodBetween(cord, end, jaw, match),
      cord: {
        ...match,
        at: jaw,
        shape: {
          type: "strut",
          radius: cord,
          from: { part: null, offset: { x: 0, y: 0, z: 0 } },
          to: { part: null, offset: { y: times(-1, lock.sag), z: times(-1, lock.tail) } },
        },
        ...(lock.matter === undefined ? {} : { yields: { type: "cord" as const, matter: lock.matter } }),
      },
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
        at: at(times(-1, lock.panSide), plus(lock.panRise, times(0.5, pan.height)), lock.panAhead),
        turn: OBJECT_TURNS.X_TO_POS_Z,
        surface: { type: "rectangle", width: pan.depth, depth: pan.width },
        matter: "steel",
      },
      ...(lock.matter === undefined ? {} : { jaw: { ...steel, at: jaw, surface: { type: "point" as const } } }),
      cock: { ...steel, at: jaw, surface: { type: "point" } },
      serpentine: {
        ...steel,
        at: at(less(times(-1, side), times(0.5, arm.width)), less(lock.thumb, times(0.5, serpentine)), times(-1, lock.behind)),
        turn: OBJECT_TURNS.Y_TO_NEG_X_ROLL,
        surface: { type: "rectangle", width: times(2, lock.thumb), depth: arm.depth },
      },
      match: { ...match, at: end, surface: { type: "point" } },
    },
    couplings: [caughtUntil<string>("cock", "trigger", freed, [lock.cock])],
  };
}
