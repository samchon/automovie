import { AutoMovieGeometryMath } from "@automovie/geometry";

import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { onPart } from "../../../internal/statement/onPart";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen } from "./bodySeen";
import { handAt } from "./handAt";
import { handCase } from "./handCase";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { playRows } from "./playRows";
import { seated } from "./seated";
import { tilted } from "../../../internal/whole-body/tilted";
import { shoulders } from "../../../internal/expression/shoulders";

/**
 * Shapes, places and movements of signs, with no claim to say anything: both hands go round, one
 * goes from the chin ahead, one taps on the other, and one turns over and back with a shrug.
 *
 * Places count in arms of the person. All places, degrees and seconds are chosen.
 */
export function signCases(): readonly IStagedCase[] {
  return [standing(), seated(turnedOver())];
}

/** Three signs. The head nods twice, lifts the chin and shakes. */
function standing(): IStagedCase {
  const [chin, palm] = [onPart("a", "chin"), onPart("a", "leftPalm")];
  const round: readonly handCase.IStroke[] = Array.from({ length: STROKES }, (_, index) => {
    const angle: number = (2 * Math.PI * (index + 1)) / STROKES;
    return {
      arrives: 0.1,
      hands: onSides({ at: before(ROUND * AutoMovieGeometryMath.sin(angle), ROUND * (AutoMovieGeometryMath.cos(angle) - 1)) }),
    };
  });
  /** The left hand waits below with the palm up, to be tapped on. */
  const base: handCase.IHand = {
    at: { ...limbs.reach(0.08, -0.2, 0.5), fingers: { x: -0.6, y: 0, z: 1 }, palm: AXES.up },
  };
  /** The tip of the index over the palm of the other hand, or on it. */
  const tip = (arrives: number, up: number, lasts: number = 0): handCase.IStroke => ({
    arrives,
    lasts,
    hands: { left: base, right: { fingers: FINGERS.one } },
    meets: [["rightIndexTip", facing(shifted(palm, { y: limbs.arm(up) })), tilted(40)]],
  });
  return handCase("sign-phrase-standing", {
    back: 0.7,
    strokes: [
      { arrives: 0.7, hands: onSides({ fingers: FINGERS.flat, at: before(0, 0) }) },
      ...round,
      {
        arrives: 0.5,
        lasts: 0.1,
        hands: { left: base, right: { fingers: FINGERS.flat } },
        meets: [["rightMiddlePad", facing(chin), tilted(50)]],
      },
      {
        arrives: 0.25,
        hands: {
          left: base,
          right: { at: { ...limbs.reach(0.12, 0.22, 0.52), fingers: { x: 0, y: 0.8, z: 1 }, palm: { x: 0, y: 1, z: -1 } } },
        },
      },
      {
        arrives: 0.25,
        hands: {
          left: base,
          right: { at: { ...limbs.reach(0.2, 0, 0.65), fingers: { x: 0, y: 0.2, z: 1 }, palm: AXES.up } },
        },
      },
      tip(0.5, 0.09),
      tip(0.15, 0),
      tip(0.15, 0.09),
      tip(0.15, 0, 0.3),
    ],
    also: [
      playRows("says", 1, [
        [0, head()],
        [0.2, head({ flexion: 10 })], [0.2, head()], [0.2, head({ flexion: 10 })], [0.2, head()],
        // The chin comes up with the touch and goes down as the hand leaves it.
        [0.5, head({ flexion: -8 })], [0.6, head()],
        // The trunk takes another side for the third sign.
        [0.5, { ...head(), ...ASIDE }],
        [0.15, { ...head({ twist: 12 }), ...ASIDE }], [0.2, { ...head({ twist: -12 }), ...ASIDE }], [0.2, { ...head({ twist: 12 }), ...ASIDE }],
        [0.2, { ...head(), ...ASIDE }],
        [0.7, head()],
      ]),
      bodySeen.apart("leftPalm", "rightPalm", ["gesture/stroke0", `gesture/stroke${STROKES}`], { least: limbs.arm(0.3) }),
      bodySeen.past("rightPalm", "sternum", AXES.ahead, ["gesture/stroke0", `gesture/stroke${STROKES}`], { least: 0 }),
      bodySeen.moved("rightPalm", "gesture/stroke0", `gesture/stroke${STROKES / 2}`, { least: limbs.arm(1.6 * ROUND) }),
      bodySeen.moved("rightMiddlePad", `gesture/stroke${STROKES + 1}`, `gesture/stroke${STROKES + 3}`, { least: limbs.arm(0.3) }),
    ],
  });
}

/** One hand turns the palm up and back twice while the head lies over to its side. */
function turnedOver(): IStagedCase {
  const [side, up] = [AXES.right, AXES.up].map((palm): handCase.IHand => ({
    fingers: FINGERS.five,
    at: { ...before(0, 0), palm },
  })) as [handCase.IHand, handCase.IHand];
  const shown = (arrives: number, hand: handCase.IHand, lasts: number = 0): handCase.IStroke => ({
    arrives,
    lasts,
    hands: { left: hand },
  });
  return handCase("sign-phrase-seated", {
    wears: { "head.abduction": -10 },
    strokes: [shown(0.7, side), shown(0.25, up), shown(0.25, side), shown(0.25, up), shown(0.25, side, 0.3)],
    also: [playRows("shrugs", 0.3, [[0, shoulders({})], [0.75, shoulders({})], [0.2, shoulders({ up: 18 })], [0.75, shoulders({ up: 18 })], [0.3, shoulders({})]]), bodySeen.past("leftPalm", "sternum", AXES.ahead, ["gesture/stroke0", "gesture/stroke4"], { least: 0 })],
  });
}

/** A flat hand before the shoulder that looks at the other one, some arms up and ahead of there. */
function before(up: number, ahead: number): handAt.IPlace {
  return { ...limbs.reach(0.23, up, 0.52 + ahead), fingers: { x: 0, y: 0.4, z: 1 }, palm: handAt.INWARD };
}

/** Degrees of the head beside an upright trunk. */
function head({ flexion = 0, twist = 0 }: { readonly flexion?: number; readonly twist?: number } = {}): playRows.IShown {
  return { "head.flexion": flexion, "head.twist": twist, "chest.twist": 0, "spine.abduction": 0 };
}

const ASIDE: playRows.IShown = { "chest.twist": 15, "spine.abduction": -5 };

/** Arms from the middle of the circle to the hand, and the places on it. */
const ROUND: number = 0.14;
const STROKES: number = 8;
