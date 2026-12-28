import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { rodPiece } from "../object-parts/rodPiece";
import type { ILongGunLockSizesBolt } from "../stage-mechanisms/ILongGunLockSizesBolt";
import type { IPropPieces } from "../stage-prop-parts/IPropPieces";

const { less, plus } = MEASURE;

/** How far the bolt has to be drawn before its handle cannot come down, metres. */
const PLAY: number = 0.001;

/**
 * A bolt action's bolt behind the breech, over the magazine's opening.
 *
 * The handle lifts about the bore's line and the bolt then draws back by its stroke. Its lugs
 * lock it in until the handle is all the way up, and a drawn bolt holds the handle there.
 *
 * @param breech The barrel's rear end along `Z`, metres.
 */
export function boltActionPieces(
  bolt: ILongGunLockSizesBolt,
  breech: IObjectPart.Measure,
): IPropPieces {
  const { reach, stroke, lift, radius, handle } = bolt;
  const long: number = stroke + bolt.body;
  const tail: IObjectPart.Measure = less(breech, long);
  const root: IObjectPart.Measure = plus(tail, bolt.knob);
  const arm: number = reach - radius;
  const steel = { matter: "steel", on: "boltSlide" } as const;
  return {
    pieces: {
      bolt: rodPiece(radius, long, {
        ...steel,
        at: [0, 0, less(breech, 0.5 * long)],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      }),
      "bolt-handle": rodPiece(handle, arm, {
        ...steel,
        at: [-0.5 * (reach + radius), 0, root],
        turn: OBJECT_TURNS.Y_TO_NEG_X_ROLL,
      }),
    },
    moves: {
      bolt: {
        type: "hinge",
        at: [0, 0, root],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        range: [0, lift],
      },
      boltSlide: {
        type: "slide",
        on: "bolt",
        at: [-reach, 0, root],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        range: [0, stroke],
      },
    },
    sites: {
      bolt: {
        ...steel,
        at: [0, 0, tail],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "round", radius },
      },
      boltSlide: bodyGrip([-reach + 0.25 * arm, 0, root], "x-y", 0.5 * arm, handle, steel),
      magazine: {
        at: [0, bolt.well, less(breech, 0.5 * stroke)],
        turn: OBJECT_TURNS.X_TO_POS_Z,
        surface: { type: "rectangle", width: stroke, depth: bolt.stack },
        depth: bolt.well + bolt.floor,
      },
    },
    couplings: [
      {
        type: "latch",
        id: "boltLugs",
        locked: { of: "boltSlide" },
        by: { of: "bolt" },
        free: { least: lift, most: lift },
      },
      {
        type: "latch",
        id: "boltRaceway",
        locked: { of: "bolt" },
        by: { of: "boltSlide" },
        free: { least: 0, most: PLAY },
      },
    ],
  };
}
