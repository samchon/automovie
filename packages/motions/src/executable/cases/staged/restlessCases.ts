import type { AutoMovieBodySide } from "@automovie/interface";

import { outOf } from "../../../internal/whole-body/outOf";
import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { SIGNS } from "../../../internal/sign/SIGNS";
import { AutoMovieMotionStance } from "../../../templates/locomotion/walking/AutoMovieMotionStance";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import type { fingerBends } from "./fingerBends";
import type { handAt } from "./handAt";
import { handCase } from "./handCase";
import { limbs } from "./limbs";
import { signCase } from "./signCase";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { standingCase } from "./standingCase";
import { still } from "../../../internal/expression/still";
import { shoulders } from "../../../internal/expression/shoulders";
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
  const snapped = (manner: string, side: AutoMovieBodySide, place: Pick<handAt.IPlace, "out" | "up" | "ahead">, wears: playRows.IShown, [count, press, reload, rests]: readonly [number, number, number, number]): IStagedCase => {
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
        { type: "distance", from: onPart("a", `${side}ThumbTip`), to: onPart("a", `${side}MiddleTip`) }, { least: limbs.arm(0.052) })),
    });
  };
  const near = limbs.reach(0.33, 0.16, 0.4);
  return [
    signCase("gesture-snap-eureka", "snap"),
    // Over the shoulder, to call somebody.
    snapped("attention", "left", limbs.reach(0.43, 0.6, 0.28), FACES.stern, [2, 0.12, 0.15, 0.2]),
    snapped("rhythm", "right", near, FACES.smile, [4, 0.15, 0.3, 0]),
  ];
}

/** The weight goes over to one foot, and the other one taps with its ball over a heel that stays. */
function taps(side: AutoMovieBodySide): IStagedCase {
  const [count, cycle, loads] = [6, 0.5, 0.5];
  const lifts = { type: "distance" as const, from: onPart("ground", "top"), to: onPart("a", `${side}ToePads`), along: AXES.up };
  return standingCase("gesture-tap-foot-standing", 0.3 + loads + count * cycle + 0.8, () => [
    playRows("wears", 0.3, [[0, still(FACES.impatient)], [loads, FACES.impatient], [count * cycle, FACES.impatient], [0.5, still(FACES.impatient)]]),
    ...["up0", `up${count - 1}`].map((up) => promised(`the toes are up at ${up}`, here(), at(`taps/${up}`), lifts, { least: limbs.metre(0.02) })),
    promised("the toes are down between", here(), at("taps/tap0"), lifts, { most: 0.01 }),
  ], () => [AutoMovieMotionStance.tap({ id: "taps", location: here(), from: STAGE_START, body: "a", side, with: "toes", count, cycle, loads })]);
}

/** Laced hands go from before the body over the head, palms up. The back arches and the trunk sways to either side. */
function stretches(): readonly IStagedCase[] {
  const stretched = (name: string, times: { readonly cycle: number; readonly lasts: number }, face: playRows.IShown): IStagedCase => {
    const { cycle, lasts } = times;
    return signCase(`gesture-stretch-${name}`, "stretch", {
      times, face, also: [
        playRows("sways", 0.3 + 0.6 + cycle / 2, [[0, { "spine.abduction": 0 }], [lasts / 4, { "spine.abduction": 5 }], [lasts / 2, { "spine.abduction": -5 }], [lasts / 4, { "spine.abduction": 0 }]]),
        ...SIDES.map((side) => promised(`the ${side} palm is over the head`, here(), at("gesture/leaves"), { type: "distance", from: held(onPart("a", "head"), STAGE_START), to: onPart("a", `${side}Palm`), along: AXES.up }, { least: limbs.arm(0.518) })),
      ],
    });
  };
  // The same with a yawn.
  return [stretched("overheadInterlaced", { cycle: 1.8, lasts: 1.6 }, {}), stretched("waking", { cycle: 2.2, lasts: 1.8 }, FACES.yawn)];
}

/** The head hangs, goes over one side to the back and over the other side to the front again. Neck and head share each angle. */
function rolls(): readonly IStagedCase[] {
  const rolled = (name: string, way: AutoMovieBodySide, [count, cycle]: readonly [number, number], [bow, back, tilt]: readonly [number, number, number], [arrives, returns]: readonly [number, number], wears: playRows.IShown = {}): IStagedCase => {
    const bent = (turn: number): playRows.IShown => {
      const flexion: number = (bow - back) / 2 + ((bow + back) / 2) * Math.cos(2 * Math.PI * turn);
      // A positive abduction lies over to the right.
      const abduction: number = (-tilt * outOf(way)) * Math.sin(2 * Math.PI * turn);
      return { "neck.flexion": flexion / 2, "head.flexion": flexion / 2, "neck.abduction": abduction / 2, "head.abduction": abduction / 2, ...wears };
    };
    const looksDown = { type: "angle", a: { type: "world" }, axisA: AXES.ahead, b: onPart("a", "head"), axisB: AXES.ahead, about: ACROSS_LEFT } as const;
    const lies = { type: "angle", a: { type: "world" }, axisA: AXES.up, b: onPart("a", "head"), axisB: AXES.up, about: AXES.ahead } as const;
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
  const rolled = (name: string, turns: readonly (readonly AutoMovieBodySide[])[], cycle: number): IStagedCase => standingCase(`gesture-stretch-${name}`, 0.3 + turns.length * cycle + 0.4, () => turns.map((sides, index) =>
    playRows(`rolls${index}`, 0.3 + index * cycle, [
      [0, shoulders({}, sides)],
      ...Array.from({ length: PARTS }, (_, part): playRows.IRow => {
        const angle: number = (2 * Math.PI * (part + 1)) / PARTS;
        return [cycle / PARTS, shoulders({ up: 11 * (1 - Math.cos(angle)), ahead: 11 * Math.sin(angle) }, sides)];
      }),
    ])));
  return [rolled("shoulderRoll", [SIDES, SIDES], 1.1), rolled("shoulderRoll-inTurn", [["left"], ["right"], ["left"], ["right"]], 0.9)];
}

/** Laced hands are pushed out until the knuckles crack, the palms away from the body, or one hand presses the fist of the other one. */
function cracks(): readonly IStagedCase[] {
  const { near, ...push } = SIGNS.crackKnuckles;
  const ahead = (least: number) => SIDES.map((side) => promised(`the ${side} palm is far ahead`, here(), at("gesture/leaves"), { type: "distance", from: held(onPart("a", "chest"), STAGE_START), to: onPart("a", `${side}Palm`), along: AXES.ahead }, { least }));
  return [
    signCase("gesture-crack-knuckles-fist", {
      near: {
        lead: { fingers: FINGERS.cupped }, other: { fingers: FINGERS.fist, at: { out: 0, up: 0, ahead: 0.43, fingers: { x: -0.8, y: 0, z: 0.6 }, palm: AXES.back } }, meets: [{ end: "leadPalm", on: "otherHandBack", hold: tilted(50) }],
      },
      times: { arrives: 0.5, lasts: 0.9, back: 0.6 }, face: FACES.determined,
    }),
    signCase("gesture-crack-knuckles-push", "crackKnuckles", { also: ahead(0.4) }),
    signCase("gesture-crack-knuckles-push-low", { ...push, near, far: { lead: { at: { out: 0.07, up: -0.28, ahead: 0.62, fingers: ACROSS, palm: { x: 0, y: -0.5, z: 1 } } } } }, { also: ahead(0.3) }),
  ];
}

/** To the other side of the body, as a place of a hand states it. */
const ACROSS = { x: -1, y: 0, z: 0 };

/** To the left in the world. A positive turn about it looks down. */
const ACROSS_LEFT = { x: 1, y: 0, z: 0 };

/** Rows of one circle of the head. */
const PARTS: number = 8;
