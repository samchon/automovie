import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import type { IHandgunSizes } from "./IHandgunSizes";
import { boredBarrel } from "./boredBarrel";
import { flintlockPieces } from "./flintlockPieces";
import { handgunTrigger } from "./handgunTrigger";
import { stockChannel } from "./stockChannel";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * A flintlock pistol on the base of its grip, the backstrap at `z = 0`.
 *
 * The stock runs under the rear of the barrel, which carries the lock at its breech. It is
 * aimed along its barrel.
 *
 * @param load The mass of its ball and charge, kilograms; 0 leaves the bore empty.
 */
export function flintlockPistolPart(
  size: IHandgunSizes & { readonly barrel: Measure; readonly ball: Measure },
  build: AutoMovieArchetypeHandgun.IBuild,
  load: number,
): IObjectPart {
  const { gripDepth, barrel, ball, width } = size;
  const line: Measure = less(size.height, build.bore);
  const breech: Measure = less(size.length, barrel);
  const tall: Measure = less(line, build.bore);
  const hand: Measure = times(0.5, gripDepth);
  const tube = boredBarrel({
    calibre: plus(ball, build.windage),
    wall: build.wall,
    plug: build.plug,
    length: barrel,
    y: line,
    z: breech,
  });
  const trigger = handgunTrigger(size.triggerReach, tall, size.triggerTravel, build.trigger);
  const lock = flintlockPieces(
    build.lock,
    { y: line, z: breech },
    build.release * size.triggerTravel,
  );
  return {
    pieces: {
      grip: boxPiece([build.grip, tall, gripDepth], {
        matter: "wood",
        at: [0, times(0.5, tall), hand],
      }),
      stock: boxPiece([width, build.stock, breech], {
        matter: "wood",
        at: [0, less(line, 0.5 * build.stock), times(0.5, breech)],
      }),
      ...stockChannel({
        width,
        height: build.stock,
        length: times(build.fore, barrel),
        clear: tube.outer,
        y: line,
        z: breech,
      }),
      barrel: tube.piece,
      ...(load > 0
        ? {
            rounds: ballPiece(times(0.5, ball), {
              matter: "lead",
              kg: load,
              at: [0, line, plus(tube.bottom, times(0.5, ball))],
            }),
          }
        : {}),
      ...trigger.pieces,
      ...lock.pieces,
    },
    moves: { ...trigger.moves, ...lock.moves },
    sites: {
      ...trigger.sites,
      ...lock.sites,
      grip: bodyGrip([0, times(0.5, tall), hand], "y-z", tall, hand, { matter: "wood" }),
      sight: {
        at: [0, plus(line, tube.outer), breech],
        surface: { type: "point" },
        matter: "steel",
      },
      frontSight: {
        at: [0, plus(line, tube.outer), plus(breech, size.sightRadius)],
        surface: { type: "point" },
        matter: "steel",
      },
      mouth: {
        at: [0, line, size.length],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "round", radius: tube.bore },
      },
    },
    rig: { couplings: lock.couplings },
  };
}
