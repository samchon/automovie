import type { AutoMovieHumanSide } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { beat } from "../../../internal/whole-body/beat";
import type { fingerBends } from "./fingerBends";
import type { handAt } from "./handAt";
import { handCase } from "./handCase";
import { onSides } from "./onSides";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { standingCase } from "./standingCase";
import { still } from "../../../internal/expression/still";
import { shoulders } from "../../../internal/expression/shoulders";
import { facing } from "../../../internal/statement/facing";
import { tilted } from "../../../internal/whole-body/tilted";

/**
 * Snapped fingers, a tapping foot, stretches, a head and shoulders that roll round and knuckles that crack.
 *
 * All places, degrees and seconds are chosen.
 */
export function restlessCases(): readonly IStagedCase[] {
  return [...snaps(), taps("right"), ...stretches(), ...rolls(), ...shoulderRolls(), ...cracks()];
}

/** The tip of the middle finger is on the tip of the thumb, whips into the palm, and the wrist goes with it. */
function snaps(): readonly IStagedCase[] {
  const pressed: fingerBends.IFingers = { Thumb: [25, 25, 15], Index: [20, 30, 15], Ring: [80, 90, 60], Little: [80, 90, 60] };
  const struck: fingerBends.IFingers = { ...pressed, Thumb: [10, 10, 5], Middle: [85, 85, 50] };
  const snapped = (manner: string, side: AutoMovieHumanSide, place: Pick<handAt.IPlace, "out" | "up" | "ahead">, wears: playRows.IShown, [count, press, reload, rests]: readonly [number, number, number, number]): IStagedCase => {
    const [first, ...others] = Array.from({ length: count }, (_, index): readonly handCase.IStroke[] => [
      {
        arrives: index === 0 ? 0.35 : reload, lasts: press, meets: [[`${side}MiddleTip`, onPart("a", `${side}ThumbTip`)]],
        hands: { [side]: { fingers: pressed, at: { ...place, fingers: { x: -0.4, y: 0.9, z: 0.5 }, palm: { x: -1, y: 0.1, z: 0.2 } } } },
      },
      { arrives: 0.05, lasts: index === count - 1 ? rests : 0, hands: { [side]: { fingers: struck, at: { ...place, fingers: { x: -0.73, y: 0.76, z: 0.48 }, palm: { x: -1, y: 0.1, z: 0.2 } } } } },
    ]).flat();
    return handCase(`gesture-snap-${manner}`, {
      strokes: [first!, ...others], wears,
      also: Array.from({ length: count }, (_, index) => promised(`the finger has left the thumb at snap ${index}`, here(), at(`gesture/stroke${2 * index + 1}`),
        { type: "distance", from: onPart("a", `${side}ThumbTip`), to: onPart("a", `${side}MiddleTip`) }, { least: 0.03 })),
    });
  };
  const near = { out: 0.19, up: 0.09, ahead: 0.23 };
  return [
    snapped("eureka", "right", near, FACES.eureka, [1, 0.18, 0.2, 0.4]),
    // Over the shoulder, to call somebody.
    snapped("attention", "left", { out: 0.25, up: 0.35, ahead: 0.16 }, FACES.stern, [2, 0.12, 0.15, 0.2]),
    snapped("rhythm", "right", near, FACES.smile, [4, 0.15, 0.3, 0]),
  ];
}

/** The weight goes over to one foot, and the other one taps with its ball over a heel that stays. */
function taps(side: AutoMovieHumanSide): IStagedCase {
  const [count, cycle, over] = [6, 0.5, 0.5];
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const root = held(onPart("a"), STAGE_START);
  const hips = (x: number): IAutoMovieMotionPlacing => ({ frame: onPart("a"), in: root, place: { x: other === "left" ? x : -x }, spread: { distance: 0.02, angle: 5 } });
  // The joint between foot and toes rises with the whole foot. The toes alone cannot lift it.
  const ball = (y: number): IAutoMovieMotionPlacing => ({ frame: onPart("a", `${side}Toes`), in: held(onPart("a", `${side}Toes`), STAGE_START), place: { y }, spread: { distance: 0.01, angle: 10 } });
  const stands = (part: string) => ({ a: onPart("ground", "top"), b: onPart("a", part), hold: keptFrom(STAGE_START), from: "begin", to: null, sets: null });
  const lifts = { type: "distance" as const, from: onPart("ground", "top"), to: onPart("a", `${side}ToePads`), along: UP };
  return standingCase("gesture-tap-foot-standing", 0.3 + over + count * cycle + 0.8, () => [
    playRows("wears", 0.3, [[0, still(FACES.impatient)], [over, FACES.impatient], [count * cycle, FACES.impatient], [0.5, still(FACES.impatient)]]),
    ...["up0", `up${count - 1}`].map((up) => promised(`the toes are up at ${up}`, here(), at(`taps/${up}`), lifts, { least: 0.02 })),
    promised("the toes are down between", here(), at("taps/tap0"), lifts, { most: 0.01 }),
  ], () => [AutoMovieMotionPassage.course({
    id: "taps", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "begin", to: null }],
    beats: [
      beat("still", 0.3), beat("over", over, { root: hips(0.045), sets: "still" }),
      ...Array.from({ length: count }, (_, index) => [
        beat(`up${index}`, cycle / 2, { named: [ball(0.035)], ...(index === 0 ? { sets: "over" } : {}) }), beat(`tap${index}`, cycle / 2, { named: [ball(0)] }),
      ]).flat(),
      beat("home", 0.5, { root: hips(0), sets: `tap${count - 1}` }),
    ],
    contacts: [
      stands(`${other}Heel`), stands(`${other}ToePads`), { ...stands(`${side}Heel`), hold: { ...keptFrom(STAGE_START), turnX: OPEN } },
      { ...stands(`${side}ToePads`), to: "over" }, { ...stands(`${side}ToePads`), from: `tap${count - 1}` },
    ],
  })]);
}

/** Laced hands go from before the body over the head, palms up. The back arches and the trunk sways to either side. */
function stretches(): readonly IStagedCase[] {
  const stretched = (name: string, [arrives, move, lasts, back]: readonly [number, number, number, number], head: number, wears: playRows.IShown): IStagedCase => {
    const arched: playRows.IShown = { "chest.flexion": -12, "spine.flexion": -6, "head.flexion": head, ...wears };
    return handCase(`gesture-stretch-${name}`, {
      back, strokes: [laced(arrives), { arrives: move, lasts, hands: onSides({ at: { from: "head", out: 0.04, up: 0.4, ahead: 0, fingers: ACROSS, palm: UP } }) }],
      also: [
        playRows("arches", 0.3, [[0, still(arched)], [arrives, still(arched)], [move, arched], [lasts, arched], [back, still(arched)]]),
        playRows("sways", 0.3 + arrives + move, [[0, { "spine.abduction": 0 }], [lasts / 4, { "spine.abduction": 5 }], [lasts / 2, { "spine.abduction": -5 }], [lasts / 4, { "spine.abduction": 0 }]]),
        ...SIDES.map((side) => promised(`the ${side} palm is over the head`, here(), at("gesture/stroke1"), { type: "distance", from: held(onPart("a", "head"), STAGE_START), to: onPart("a", `${side}Palm`), along: UP }, { least: 0.3 })),
      ],
    });
  };
  return [
    stretched("overheadInterlaced", [0.6, 0.9, 1.6, 0.9], -8, {}),
    // The same with a yawn.
    stretched("waking", [0.6, 1.1, 1.8, 0.9], -10, FACES.yawn),
  ];
}

/** The head hangs, goes over one side to the back and over the other side to the front again. Neck and head share each angle. */
function rolls(): readonly IStagedCase[] {
  const rolled = (name: string, way: AutoMovieHumanSide, [count, cycle]: readonly [number, number], [bow, back, tilt]: readonly [number, number, number], [arrives, returns]: readonly [number, number], wears: playRows.IShown = {}): IStagedCase => {
    const bent = (turn: number): playRows.IShown => {
      const flexion: number = (bow - back) / 2 + ((bow + back) / 2) * Math.cos(2 * Math.PI * turn);
      // A positive abduction lies over to the right.
      const abduction: number = (way === "left" ? -tilt : tilt) * Math.sin(2 * Math.PI * turn);
      return { "neck.flexion": flexion / 2, "head.flexion": flexion / 2, "neck.abduction": abduction / 2, "head.abduction": abduction / 2, ...wears };
    };
    const looksDown = { type: "angle", a: { type: "world" }, axisA: AHEAD, b: onPart("a", "head"), axisB: AHEAD, about: ACROSS_LEFT } as const;
    const lies = { type: "angle", a: { type: "world" }, axisA: UP, b: onPart("a", "head"), axisB: UP, about: AHEAD } as const;
    return standingCase(`gesture-stretch-${name}`, 0.3 + arrives + count * cycle + returns + 0.3, () => [
      playRows("rolls", 0.3, [
        [0, still(bent(0))], [arrives, bent(0)],
        ...Array.from({ length: count * PARTS }, (_, index): playRows.IRow => [cycle / PARTS, bent((index + 1) / PARTS)]), [returns, still(bent(0))],
      ]),
      promised("it hangs at first", here(), at("rolls/key1"), looksDown, { least: bow - 3 }),
      // Over to the left is a negative turn about the line of sight.
      promised("it goes over that side", here(), at("rolls/key3"), lies, way === "left" ? { most: 3 - tilt } : { least: tilt - 3 }),
      promised("it lies back halfway", here(), at("rolls/key5"), looksDown, { most: 3 - back }),
    ]);
  };
  const short = [[1, 1.2], [18, 10, 15], [0.35, 0.4]] as const;
  return [
    rolled("neckRoll", "left", ...short), rolled("neckRoll-right", "right", ...short),
    rolled("neckLoosening", "left", [2, 3.2], [32, 16, 26], [0.8, 0.9], FACES.serene),
  ];
}

/** The shoulders go ahead, up, back and down in a circle, both at once or one after the other. */
function shoulderRolls(): readonly IStagedCase[] {
  const rolled = (name: string, turns: readonly (readonly AutoMovieHumanSide[])[], cycle: number): IStagedCase => standingCase(`gesture-stretch-${name}`, 0.3 + turns.length * cycle + 0.4, () => turns.map((sides, index) =>
    playRows(`rolls${index}`, 0.3 + index * cycle, [
      [0, shoulders({}, sides)],
      ...Array.from({ length: PARTS }, (_, part): playRows.IRow => {
        const angle: number = (2 * Math.PI * (part + 1)) / PARTS;
        return [cycle / PARTS, shoulders({ up: 11 * (1 - Math.cos(angle)), ahead: 11 * Math.sin(angle) }, sides)];
      }),
    ])));
  return [rolled("shoulderRoll", [SIDES, SIDES], 1.1), rolled("shoulderRoll-inTurn", [["left"], ["right"], ["left"], ["right"]], 0.9)];
}

/** Laced hands are pushed out until the knuckles crack, the palms away from the body. */
function cracks(): readonly IStagedCase[] {
  const pushed = (name: string, to: Pick<handAt.IPlace, "up" | "ahead" | "palm">, less: number): IStagedCase => handCase(`gesture-crack-knuckles-${name}`, {
    back: 0.6, wears: FACES.determined, strokes: [laced(0.5, 0.03, 0.2), { arrives: 0.4, lasts: 0.8, hands: onSides({ at: { out: 0.04, fingers: ACROSS, ...to } }) }],
    also: SIDES.map((side) => promised(`the ${side} palm is far ahead`, here(), at("gesture/stroke1"), { type: "distance", from: held(onPart("a", "chest"), STAGE_START), to: onPart("a", `${side}Palm`), along: AHEAD }, { least: less })),
  });
  // One hand closes over the fist of the other one and presses it.
  const pressed: IStagedCase = handCase("gesture-crack-knuckles-fist", {
    back: 0.6, wears: FACES.determined,
    strokes: [{
      arrives: 0.5, lasts: 0.9, meets: [["rightPalm", facing(onPart("a", "leftHandBack")), tilted(50)]],
      hands: { left: { fingers: FINGERS.fist, at: { out: 0, up: 0, ahead: 0.25, fingers: { x: -0.8, y: 0, z: 0.6 }, palm: { x: 0, y: 0, z: -1 } } }, right: { fingers: FINGERS.cupped } },
    }],
  });
  return [pressed, pushed("push", { up: 0.03, ahead: 0.46, palm: AHEAD }, 0.4), pushed("push-low", { up: -0.16, ahead: 0.36, palm: { x: 0, y: -0.5, z: 1 } }, 0.3)];
}

/** Both hands before the body with their fingers through each other, the palms to it. */
function laced(arrives: number, up: number = 0, ahead: number = 0.23): handCase.IStroke {
  return { arrives, hands: onSides({ fingers: FINGERS.clasped, at: { out: 0.04, up, ahead, fingers: { x: -1, y: 0.2, z: 0 }, palm: { x: 0, y: 0, z: -1 } } }) };
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const UP = { x: 0, y: 1, z: 0 };
const AHEAD = { x: 0, y: 0, z: 1 };

/** To the other side of the body, as a place of a hand states it. */
const ACROSS = { x: -1, y: 0, z: 0 };

/** To the left in the world. A positive turn about it looks down. */
const ACROSS_LEFT = { x: 1, y: 0, z: 0 };

/** Rows of one circle of the head. */
const PARTS: number = 8;
