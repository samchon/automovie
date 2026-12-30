import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import type { ILongGunLockSizes } from "../stage-mechanisms/ILongGunLockSizes";
import type { IPropPieces } from "../stage-prop-parts/IPropPieces";
import { flintlockPieces } from "./flintlockPieces";
import { ramrodPieces } from "./ramrodPieces";
import { stockChannel } from "./stockChannel";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Half the width of the rib that carries the pipes, metres. */
const RIB: number = 0.002;

/**
 * A musket's flintlock, its ramrod in open pipes on a rib under the barrel, and the stud over
 * its muzzle that a bayonet's slot takes. The rod draws forward until its tail leaves the front
 * pipe.
 *
 * @param span The breech and muzzle positions on the barrel, metres.
 * @param build The gun's build, of which the barrel and the stock's flank are read.
 * @param freed The last travel of the gun's `trigger` at which the sear holds, metres.
 */
export function musketActionPieces(
  { flint, rod, stud }: ILongGunLockSizes,
  span: Readonly<Record<"breech" | "muzzle", Measure>>,
  { barrelRadius, receiverWidth, foreEndDiameter, foreEndLength }: AutoMovieArchetypeLongGun.IPartBuild,
  freed: Measure,
): IPropPieces & Pick<IObjectPart, "groups"> {
  const { breech, muzzle } = span;
  const lock = flintlockPieces(flint, { y: 0, z: breech, flank: times(0.5, receiverWidth) }, freed);
  const front: Measure = less(muzzle, less(rod.pipe, rod.ring));
  const length: Measure = less(muzzle, breech);
  const step = MEASURE.over(less(length, rod.pipe), { dimension: "{pipe.count}" });
  const hold = plus(breech, step);
  const fore = plus(hold, times(0.5, foreEndLength));
  const radius = times(0.5, foreEndDiameter);
  const channel = (run: Measure) => stockChannel({
    width: foreEndDiameter, height: plus(radius, rod.drop), length: run,
    clear: barrelRadius, y: 0, z: breech,
    rod: { from: less(rod.below, rod.band), to: plus(rod.below, rod.band) },
  });
  const ramrod = ramrodPieces(
    {
      y: times(-1, rod.below),
      z: muzzle,
      radius: rod.radius,
      length,
      travel: plus(length, less(rod.ring, rod.pipe)),
      free: less(rod.pipe, rod.ring),
    },
    { radius: rod.band, bore: plus(rod.radius, rod.play), length: times(2, rod.ring) },
    { "pipe-{pipe.next}": less(less(muzzle, rod.pipe), times({ dimension: "{pipe}" }, step)) },
  );
  const { "pipe-{pipe.next}": pipe, ...pieces } = ramrod.pieces;
  const rib: Measure = less(less(rod.below, rod.band), barrelRadius);
  const seat = { turn: OBJECT_TURNS.Y_TO_POS_Z, surface: { type: "round", radius: barrelRadius } } as const;
  return {
    groups: [{
      index: "pipe",
      count: { name: "pipes", value: rod.pipes, least: 1, reason: "A pipe holds the ramrod." },
      each: { pieces: { "pipe-{pipe.next}": pipe! } },
      empty: { pieces: channel(times(0.5, foreEndLength)) },
      atFirst: {
        pieces: {
          ...channel(less(fore, breech)),
          "pipe-rib": boxPiece([times(2, RIB), rib, less(front, fore)], {
            sizing: { enabled: { operator: ">", left: rib, right: 0 } },
            matter: "steel",
            at: [0, less(times(-1, barrelRadius), times(0.5, rib)), times(0.5, plus(front, fore))],
          }),
        },
        sites: {
          foreEnd: bodyGrip([0, times(-1, rod.drop), hold], "z-y", foreEndLength, radius, { matter: "wood" }),
        },
      },
    }],
    pieces: {
      ...lock.pieces,
      ...pieces,
      stud: boxPiece([stud.width, stud.height, stud.length], {
        matter: "steel",
        at: [0, plus(barrelRadius, times(0.5, stud.height)), less(muzzle, stud.back)],
      }),
    },
    moves: { ...lock.moves, ...ramrod.moves },
    sites: {
      ...lock.sites,
      ...ramrod.sites,
      pipe: {
        at: [0, times(-1, rod.below), front],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "round", radius: plus(rod.radius, rod.play) },
      },
      bayonet: { ...seat, at: [0, 0, muzzle] },
      // A socket bayonet starts here and slides straight back over the muzzle.
      bayonetEntry: { ...seat, at: [0, 0, plus(muzzle, stud.approach)] },
    },
    couplings: lock.couplings,
  };
}
