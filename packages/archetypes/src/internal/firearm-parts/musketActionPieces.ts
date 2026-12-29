import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import type { ILongGunLockSizes } from "../stage-mechanisms/ILongGunLockSizes";
import type { IPropPieces } from "../stage-prop-parts/IPropPieces";
import { flintlockPieces } from "./flintlockPieces";
import { ramrodPieces } from "./ramrodPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Half the width of the rib that carries the pipes, metres. */
const RIB: number = 0.002;

/**
 * A musket's flintlock, its ramrod in open pipes on a rib under the barrel, and the stud over
 * its muzzle that a bayonet's slot takes. The rod draws forward until its tail leaves the front
 * pipe.
 *
 * @param span The barrel's rear end and its muzzle, the front end of the fore-stock, and the way
 *   from one pipe to the next, metres.
 * @param build The gun's build, of which the barrel and the stock's flank are read.
 * @param freed The last travel of the gun's `trigger` at which the sear holds, metres.
 */
export function musketActionPieces(
  { flint, rod, stud }: ILongGunLockSizes,
  span: Readonly<Record<"breech" | "muzzle" | "fore" | "step", Measure>>,
  { barrelRadius, receiverWidth }: AutoMovieArchetypeLongGun.IPartBuild,
  freed: number,
): IPropPieces {
  const { breech, muzzle, fore } = span;
  const lock = flintlockPieces(flint, { y: 0, z: breech, flank: 0.5 * receiverWidth }, freed);
  const front: Measure = less(muzzle, rod.pipe - rod.ring);
  const length: Measure = less(muzzle, breech);
  const ramrod = ramrodPieces(
    {
      y: -rod.below,
      z: muzzle,
      radius: rod.radius,
      length,
      travel: plus(length, rod.ring - rod.pipe),
      free: rod.pipe - rod.ring,
    },
    { radius: rod.band, bore: rod.radius + rod.play, length: 2 * rod.ring },
    Object.fromEntries(
      Array.from({ length: rod.pipes }, (_, k) => [
        `pipe-${k + 1}`,
        less(less(muzzle, rod.pipe), times(k, span.step)),
      ]),
    ),
  );
  const rib: number = rod.below - rod.band - barrelRadius;
  const seat = { turn: OBJECT_TURNS.Y_TO_POS_Z, surface: { type: "round", radius: barrelRadius } } as const;
  return {
    pieces: {
      ...lock.pieces,
      ...ramrod.pieces,
      ...(rod.pipes > 0 && rib > 0
        ? {
            "pipe-rib": boxPiece([2 * RIB, rib, less(front, fore)], {
              matter: "steel",
              at: [0, -barrelRadius - 0.5 * rib, times(0.5, plus(front, fore))],
            }),
          }
        : {}),
      stud: boxPiece([stud.width, stud.height, stud.length], {
        matter: "steel",
        at: [0, barrelRadius + 0.5 * stud.height, less(muzzle, stud.back)],
      }),
    },
    moves: { ...lock.moves, ...ramrod.moves },
    sites: {
      ...lock.sites,
      ...ramrod.sites,
      pipe: {
        at: [0, -rod.below, front],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "round", radius: rod.radius + rod.play },
      },
      bayonet: { ...seat, at: [0, 0, muzzle] },
      // A socket bayonet starts here and slides straight back over the muzzle.
      bayonetEntry: { ...seat, at: [0, 0, plus(muzzle, stud.approach)] },
    },
    couplings: lock.couplings,
  };
}
