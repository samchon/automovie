import { MEASURE } from "../authored-measures/MEASURE";
import type { IPercussionLockSizes } from "../firearm-geometry/IPercussionLockSizes";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import type { IPropPieces } from "../stage-prop-parts/IPropPieces";
import { caughtUntil } from "../rig-ties/caughtUntil";

const { plus, less, times } = MEASURE;

/** The density of a cap's copper, kg/m³. */
const COPPER: number = 8960;

/**
 * A percussion lock on the right of the breech, the barrel's line at `y = 0`.
 *
 * The side hammer rests with its nose on the nipple, or on the cap that sits there, and is drawn
 * back by its spur, until the sear catches it.
 *
 * @param lock Its sizes, metres and degrees.
 * @param breech The breech along `Z`, metres.
 * @param capped Whether a cap sits on the nipple.
 * @param freed The last travel of the gun's `trigger` at which the sear holds, metres.
 */
export function percussionLockPieces(
  lock: Readonly<IPercussionLockSizes>,
  breech: IObjectPart.Measure,
  capped: boolean,
  freed: IObjectPart.Measure,
): IPropPieces {
  const { side, nippleHeight, cap } = lock;
  const at = (x: IObjectPart.Measure, y: IObjectPart.Measure, z: IObjectPart.Measure): IObjectPart.Point => [x, y, plus(breech, z)];
  const pivot: IObjectPart.Point = at(times(-1, side), times(-1, lock.pivotDrop), times(-1, lock.pivotBack));
  const head: IObjectPart.Point = at(times(-1, side), lock.head, times(-1, lock.headBack));
  const spur: IObjectPart.Point = at(
    times(-1, side),
    plus(lock.head, lock.spurRise),
    less(times(-1, lock.headBack), lock.spurBack),
  );
  const top = plus(lock.nippleFoot, nippleHeight);
  // A cap's closed end stands over the nipple, and the hammer rests on it.
  const crown = capped ? times(2, cap) : 0;
  const bore = plus(lock.nipple, times(0.5, cap));
  const steel = { matter: "steel", on: "cock" } as const;
  return {
    pieces: {
      nipple: rodPiece(lock.nipple, nippleHeight, {
        matter: "steel",
        at: at(times(-1, lock.nippleSide), plus(lock.nippleFoot, times(0.5, nippleHeight)), lock.nippleAhead),
      }),
      ...(capped
        ? {
            cap: turnedPiece(
              [
                { y: times(-0.5, nippleHeight), radius: plus(bore, cap), bore },
                { y: 0, radius: plus(bore, cap), bore },
                { y: cap, radius: plus(bore, cap) },
                { y: crown, radius: plus(bore, cap) },
              ],
              {
                matter: "steel",
                kgPerM3: COPPER,
                at: at(times(-1, lock.nippleSide), top, lock.nippleAhead),
              },
            ),
          }
        : {}),
      hammer: rodBetween(lock.hammer, pivot, head, steel),
      "hammer-nose": rodBetween(
        lock.hammer,
        at(times(-1, lock.nippleSide), plus(top, crown), lock.nippleAhead),
        head,
        steel,
      ),
      "hammer-spur": rodBetween(lock.spur, head, spur, steel),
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
      nipple: {
        at: at(times(-1, lock.nippleSide), top, lock.nippleAhead),
        surface: { type: "round", radius: lock.nipple },
        matter: "steel",
      },
      cock: { ...steel, at: head, surface: { type: "point" } },
      hammer: {
        ...steel,
        at: spur,
        surface: { type: "span", length: times(2, lock.spur), radius: lock.spur },
      },
    },
    couplings: [caughtUntil<string>("cock", "trigger", freed, [lock.cock])],
  };
}
