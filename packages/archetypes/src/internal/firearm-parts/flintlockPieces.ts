import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { rodBetween } from "../object-parts/rodBetween";
import { caughtUntil } from "../rig-ties/caughtUntil";
import type { IFirearmFlintlock } from "../stage-mechanisms/IFirearmFlintlock";
import type { IPropPieces } from "../stage-prop-parts/IPropPieces";


const { plus, less, times } = MEASURE;

/**
 * A flintlock on the right of a gun's breech, its muzzle toward `+Z`.
 *
 * Its plate lies on the stock's flank. The pan stands still beside the touch hole under the
 * frizzen, which opens forward. The cock rests with its jaw on the frizzen and is drawn back by
 * its spur, until the sear catches it.
 *
 * @param lock Its sizes, metres and degrees.
 * @param hole The touch hole: the height of the barrel's line and the breech along `Z`, with
 *   `flank`, the stock's side off that line.
 * @param freed The last travel of the gun's `trigger` at which the sear holds, metres.
 */
export function flintlockPieces(
  lock: Readonly<IFirearmFlintlock>,
  hole: Readonly<Record<"y" | "z" | "flank", IObjectPart.Measure>>,
  freed: IObjectPart.Measure,
): IPropPieces {
  const { side, jaw, spur, height, plate, depth, steel } = lock;
  const at = (x: IObjectPart.Measure, y: IObjectPart.Measure, z: IObjectPart.Measure): IObjectPart.Point => [
    x,
    plus(hole.y, y),
    plus(hole.z, z),
  ];
  const head: IObjectPart.Point = at(times(-1, side), plus(lock.rise, height), lock.frizzen);
  const thumb: IObjectPart.Point = at(
    times(-1, side),
    plus(plus(lock.rise, height), spur.up),
    less(lock.frizzen, spur.back),
  );
  const cock = { matter: "steel", on: "cock" } as const;
  const frizzen = { matter: "steel", on: "frizzen" } as const;
  return {
    pieces: {
      "lock-plate": boxPiece([plate, height, plus(lock.cock, lock.frizzen)], {
        matter: "steel",
        at: at(less(times(-0.5, plate), hole.flank), 0, times(0.5, less(lock.frizzen, lock.cock))),
      }),
      pan: boxPiece([lock.pan, depth, lock.pan], {
        matter: "steel",
        at: at(times(-1, side), lock.rise, lock.pan),
      }),
      frizzen: boxPiece([lock.pan, height, steel], {
        ...frizzen,
        at: at(times(-1, side), plus(lock.rise, times(0.5, height)), lock.frizzen),
      }),
      cock: rodBetween(jaw, at(times(-1, side), 0, times(-1, lock.cock)), head, cock),
      spur: rodBetween(jaw, head, thumb, cock),
    },
    moves: {
      frizzen: {
        type: "hinge",
        at: at(times(-1, side), lock.rise, lock.frizzen),
        turn: OBJECT_TURNS.Y_TO_POS_X,
        range: [0, lock.open],
      },
      cock: {
        type: "hinge",
        at: at(times(-1, side), 0, times(-1, lock.cock)),
        turn: OBJECT_TURNS.Y_TO_NEG_X_ROLL,
        range: [0, lock.full],
      },
    },
    sites: {
      pan: {
        at: at(times(-1, side), plus(lock.rise, times(0.5, depth)), lock.pan),
        turn: OBJECT_TURNS.X_TO_POS_Z,
        surface: { type: "rectangle", width: lock.pan, depth: lock.pan },
        matter: "steel",
      },
      frizzen: {
        ...frizzen,
        at: at(times(-1, side), plus(lock.rise, times(0.5, height)), less(lock.frizzen, times(0.5, steel))),
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "rectangle", width: lock.pan, depth: height },
      },
      cock: { ...cock, at: head, surface: { type: "point" } },
      spur: { ...cock, at: thumb, surface: { type: "span", length: times(2, jaw), radius: jaw } },
    },
    couplings: [caughtUntil<string>("cock", "trigger", freed, [lock.full])],
  };
}
