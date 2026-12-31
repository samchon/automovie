import type { AutoMovieBodySide, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";

import { outOf } from "../../../internal/whole-body/outOf";
import { OPEN } from "../../../internal/statement/OPEN";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { here } from "../../../internal/test/here";
import { STAGE_GRAVITY } from "../../../internal/test/staging/STAGE_GRAVITY";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { AXES } from "./AXES";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { beat } from "../../../internal/whole-body/beat";
import { bodySeen } from "./bodySeen";
import { danceWay } from "./danceWay";
import type { fingerBends } from "./fingerBends";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { grooves } from "./grooves";
import { handAt } from "./handAt";
import { handCase } from "./handCase";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import type { playRows } from "./playRows";
import { seated } from "./seated";
import { setCase } from "./setCase";
import { standingCase } from "./standingCase";
import { tilted } from "../../../internal/whole-body/tilted";
import { shoulders } from "../../../internal/expression/shoulders";

/**
 * Dances of one person over two bars: at a party and in a club, a head that bobs, hip hop, pop, a
 * celebration with hops and a turn, and a charleston. The first beat comes 0.8 s after the begin.
 *
 * All degrees and shares of the limbs are chosen.
 */
export function danceCases(): readonly IStagedCase[] {
  return [
    ...parties(), ...bobs(), ...clubs(), ...hipHop(), robot(), disco(), chorus(), celebration("left"), celebration("right"), charleston(),
  ];
}

type IStroke = Omit<handCase.IStroke, "arrives" | "lasts">;

/** Seconds until the first beat. */
const OPENS: number = 0.8;

/** Second of a beat, which may lie between two. */
const beatAt = (seconds: number, n: number): number => OPENS + (n - 1) * seconds;

/** Strokes at stated seconds, each for so long. */
function strokesAt(rows: readonly (readonly [when: number, lasts: number, stroke: IStroke])[]): handCase.IShown["strokes"] {
  const [first, ...others] = rows.map(([when, lasts, stroke], index): handCase.IStroke => {
    const before = rows[index - 1];
    return { ...stroke, arrives: when - (before === undefined ? 0.3 : before[0] + before[1]), lasts };
  });
  return [first!, ...others];
}

/** Both hands at places that they change on every beat. */
function alternating(seconds: number, count: number, one: handAt.IPlace, other: handAt.IPlace): handCase.IShown["strokes"] {
  return strokesAt(Array.from({ length: count }, (_, index) => {
    const [left, right] = index % 2 === 0 ? [one, other] : [other, one];
    return [beatAt(seconds, index + 1), 0.05, { hands: { left: { at: left, fingers: FINGERS.eased }, right: { at: right, fingers: FINGERS.eased } } }] as const;
  }));
}

/** The head nods on every beat, and the shoulders come up between. */
function nods(seconds: number, count: number, degrees: number): IAutoMovieStagingGroup {
  return grooves.run({ id: "nods", from: FIRST, seconds, count }, [grooves.sways({ "head.flexion": degrees, ...shoulders({}) }, { "head.flexion": 0, ...shoulders({ up: degrees / 2 }) })]);
}

/** Steps on the beats, bar after bar. */
function inBars(seconds: number, count: number, bar: readonly (readonly [side: AutoMovieBodySide, beatsHeld: number, x: number, z?: number])[]): danceWay.ISteps["steps"] {
  const [first, ...others] = Array.from({ length: count }, (_, index): danceWay.IStep => {
    const [side, beatsHeld, x, z = 0] = bar[index % bar.length]!;
    const until: string | null = index + beatsHeld < count ? `off beat${index + beatsHeld + 1}` : null;
    return { name: `beat${index + 1}`, until, at: beatAt(seconds, index + 1), side, foot: { x, z } };
  });
  return [first!, ...others];
}

/** Both feet are at last where they were. */
function closed(when: string = "dances/stood"): readonly IAutoMovieStagingStatement[] {
  return SIDES.map((side) => bodySeen.moved(`${side}Sole`, "dances/begin", when, { most: limbs.leg(0.043) }));
}

/** To the left with one foot and closed, and back to the right and closed. */
const aside = (metres: number) => [["left", 3, metres], ["right", 1, metres], ["right", 3, 0], ["left", 1, 0]] as const;

function parties(): readonly IStagedCase[] {
  const seconds: number = 60 / 112;
  const danced = (name: string, steps: danceWay.ISteps["steps"], closes: number | null, also: readonly IAutoMovieStagingStatement[]): IStagedCase => handCase(`dance-party-${name}`, {
    strokes: alternating(seconds, steps.length, AIR, LOW), wears: FACES.grin, stands: () => [danceWay.steps({ steps, closes, opening: { left: "off beat1", right: "off beat2" }, endFacing: 0 })],
    also: [
      nods(seconds, steps.length, 6), ...also,
      bodySeen.past("leftPalm", "leftShoulderTop", AXES.up, "dances/beat1", { least: 0 }), bodySeen.past("rightShoulderTop", "rightPalm", AXES.up, "dances/beat1", { least: 0 }), bodySeen.past("rightPalm", "rightShoulderTop", AXES.up, "dances/beat2", { least: 0 }),
    ],
  });
  const bars = (count: number) => inBars(seconds, count, aside(0.13));
  const [first, second, third] = bars(3);
  const sway = { opens: OPENS, seconds, ...danceWay.EIGHT_ASIDE, aside: -0.048, sinks: 0.022 } as const;
  return [
    danced("step", bars(8), 0.4, closed()),
    handCase("dance-party-snap", {
      strokes: strokesAt([1, 2, 3, 4, 5, 6, 7, 8].map((n) => [beatAt(seconds, n), 0.08, { hands: onSides(n % 2 === 1 ? { at: LOW, fingers: PRESSED } : { at: HIGH, fingers: SNAPPED }) }])),
      wears: FACES.smile, stands: () => [danceWay.sways(sway)],
      also: [
        nods(seconds, 8, 5), grooves.run({ id: "twists", from: FIRST, seconds: 2 * seconds, count: 4 }, [grooves.sways({ "spine.twist": 4 }, { "spine.twist": -4 })]), ...["beat2", "beat4"].map((when) => bodySeen.past("rightPalm", "abdomen", AXES.up, `dances/${when}`, { least: 0 })), ...closed(),
      ],
    }),
    // The music stops after three beats: the figure is danced to its end, only closed, or left as it is.
    danced("stopped-finish", bars(4), 0.4, closed()),
    danced("stopped-close", [{ ...first, until: "off closes" }, second!, third!, { name: "closes", until: null, at: beatAt(seconds, 3.7), side: "left", foot: {} }], 0.4, closed()),
    danced("stopped-cut", [first, second!, third!], null, [bodySeen.moved("leftSole", "dances/begin", "dances/beat3", { least: limbs.leg(0.097), most: limbs.leg(0.182) }, AXES.left)]),
  ];
}

/** The head goes with the music, over a tapping foot or, on a stool, a tapping finger. */
function bobs(): readonly IStagedCase[] {
  const [seconds, count] = [60 / 112, 8] as const;
  const taps = (joint: string, up: number): IAutoMovieStagingGroup =>
    grooves.run({ id: "taps", from: FIRST, seconds, count }, [grooves.sways({ [joint]: 0 }, { [joint]: up })]);
  const total: number = beatAt(seconds, count + 1) + 0.8;
  const nodded = bodySeen.bent("head", "nods/end", 8, 16);
  return [
    standingCase("dance-head-bob", total, () => [
      nods(seconds, count, 12), taps("rightFoot.flexion", 15), nodded, ...[1, 2, 3].flatMap((n) => [
        bodySeen.past("rightToePads", GROUND_TOP, AXES.up, `dances/up${n}`, { least: limbs.leg(0.022) }), bodySeen.past("rightToePads", GROUND_TOP, AXES.up, `dances/beat${n + 1}`, { most: limbs.leg(0.016) }),
      ]),
      bodySeen.moved("rightHeel", "dances/begin", "dances/stood", { most: limbs.leg(0.021) }), ...closed(),
    ], () => [danceWay.sways({ opens: OPENS, seconds, ...danceWay.EIGHT, free: ["rightToePads"] })]),
    seated(standingCase("dance-head-bob-seated", total, () => [nods(seconds, count, 12), taps("rightIndexProximal.flexion", -20), nodded])),
  ];
}

/** Bent arms that pump against each other, over small steps or a sway. */
function clubs(): readonly IStagedCase[] {
  const [seconds, count] = [60 / 112, 8] as const;
  const danced = (variant: string, stands: () => IAutoMovieStagingGroup): IStagedCase => handCase(`dance-club-${variant}`, {
    strokes: alternating(seconds, count, HIGH, LOW), stands: () => [stands()],
    also: [
      nods(seconds, count, 8), ...closed(),
      ...SIDES.flatMap((side, index) => [1, 3].map((n) => bodySeen.past(`${side}Palm`, `${otherOf(side)}Palm`, AXES.up, `dances/beat${n + index}`, { least: limbs.arm(0.173) }))),
    ],
  });
  const [steps, sway] = [inBars(seconds, count, aside(0.085)), { opens: OPENS, seconds, ...danceWay.EIGHT_ASIDE, aside: -0.059, sinks: 0.027 }] as const;
  return [danced("stepTap", () => danceWay.steps({ steps, lift: 0.022, opening: { left: "off beat1", right: "off beat2" }, endFacing: 0 })), danced("weightShift", () => danceWay.sways(sway))];
}

/** One foot across the other one with a wave down the arm, and ribs that jump between two stops. */
function hipHop(): readonly IStagedCase[] {
  const [seconds, count] = [60 / 92, 8] as const;
  const steps = inBars(seconds, count, [["right", 2, 0.27, 0.13], ["left", 2, 0.1], ["right", 2, 0], ["left", 2, 0]]);
  const hits = (one: number, other: number, snap: number): grooves.IVoice => grooves.stops({ "chest.flexion": one }, { "chest.flexion": other }, snap / (2 * seconds));
  /** The arm goes up from the shoulder on, and the hand comes last and hangs down before it falls. */
  const wave: readonly (readonly [n: number, place: handAt.IPlace])[] = [
    [3, { ...limbs.reach(0.621, -0.345, 0.138), fingers: { x: 0.3, y: -1, z: 0.2 }, palm: AXES.down }], [3.25, { ...limbs.reach(0.897, 0.034, 0.172), fingers: { x: 0.7, y: -0.7, z: 0.1 }, palm: { x: -0.7, y: -0.7, z: 0 } }],
    [3.5, { ...limbs.reach(1.069, 0.379, 0.172), fingers: { x: 1, y: 0, z: 0.1 }, palm: AXES.down }], [3.75, { ...limbs.reach(1.034, 0.379, 0.172), fingers: { x: 0.7, y: -0.7, z: 0.1 }, palm: { x: -0.7, y: -0.7, z: 0 } }],
  ];
  const waved: readonly (readonly [n: number, hand: handCase.IHand])[] = [...wave.map(([n, at]) => [n, { at }] as const), [4.5, { arm: [5, 25, 4] }]];
  const swept = [0, 4].flatMap((bar) => waved.map(([n, hand]) => [beatAt(seconds, n + bar), 0, { hands: { right: { ...hand, fingers: FINGERS.eased }, left: { arm: [10, 60] } } }] as const));
  return [
    handCase("dance-hip-hop-crossWave", {
      strokes: strokesAt(swept), stands: () => [danceWay.steps({ steps, opening: { left: "off beat2", right: "off beat1" }, endFacing: 0 })],
      also: [
        nods(seconds, count, 8), grooves.run({ id: "hits", from: FIRST, seconds: 2 * seconds, count: count / 2 }, [hits(0, -9, 0.08)]), ...closed(),
        bodySeen.past("rightSole", "leftSole", AXES.ahead, "dances/beat1", { least: limbs.leg(0.087) }), bodySeen.past("rightSole", "leftSole", AXES.left, "dances/beat1", { least: limbs.leg(0.022) }),
        bodySeen.past("rightPalm", "rightElbow", AXES.right, "gesture/stroke2", { least: limbs.arm(0.259) }), bodySeen.past("rightPalm", "rightMiddleTip", AXES.up, "gesture/stroke3", { least: limbs.arm(0.087) }),
      ],
    }),
    standingCase("dance-hip-hop-isolation", beatAt(seconds, count + 1) + 0.8, () => [
      nods(seconds, count, 5), grooves.run({ id: "hits", from: FIRST, seconds: 2 * seconds, count: count / 2 }, [hits(-8, 6, 0.07)]), ...closed(),
      // A stop lasts from its beat to the next one.
      bodySeen.bent("chest", "dances/up1", -14, -2), bodySeen.bent("chest", "dances/up2", 0, 12), bodySeen.bent("chest", "dances/up3", -14, -2),
    ], () => [danceWay.sways({ opens: OPENS, seconds, ...danceWay.EIGHT, sinks: 0.032 })]),
  ];
}

/** A routine of eight beats on both feet, with strokes of the hands. */
type Pop<T> = T extends unknown ? Omit<T, "opens" | "seconds"> : never;

function popped(name: string, sway: Pop<danceWay.ISway>, strokes: handCase.IShown["strokes"], also: readonly IAutoMovieStagingStatement[], wears: playRows.IShown | null = FACES.grin): IStagedCase {
  return handCase(`dance-pop-${name}`, { strokes, ...(wears === null ? {} : { wears }), stands: () => [danceWay.sways({ ...sway, opens: OPENS, seconds: POP })], also: [...also, ...closed()] });
}
const POP: number = 60 / 112;

/** One arm after the other snaps up like a hinge, and the head turns from stop to stop. */
function robot(): IStagedCase {
  const [snap, up, down] = [0.09, { arm: [60, 90], fingers: FINGERS.flat }, { arm: [0, 10], fingers: FINGERS.flat }] as const;
  const turned = (sign: number): playRows.IShown => ({ "chest.twist": 18 * sign, "head.twist": 20 * sign });
  return popped("robot", danceWay.EIGHT, strokesAt([1, 2, 3, 4, 5, 6, 7, 8].flatMap((n) => {
    const hands: IStroke = n % 2 === 1 ? { hands: { left: up, right: down } } : { hands: { left: down, right: up } };
    return [[beatAt(POP, n) + snap, POP - 2 * snap, hands]] as const;
  })), [
    grooves.run({ id: "stops", from: FIRST, seconds: 2 * POP, count: 4 }, [grooves.stops(turned(1), turned(-1), snap / (2 * POP))]),
    bodySeen.past("leftPalm", "rightPalm", AXES.up, "dances/up1", { least: limbs.arm(0.518) }), bodySeen.past("rightPalm", "leftPalm", AXES.up, "dances/up2", { least: limbs.arm(0.518) }),
    bodySeen.turned("head", { type: "world" }, "dances/up1", { least: 25, most: 50 }), bodySeen.turned("head", { type: "world" }, "dances/up2", { least: -50, most: -25 }),
  ], null);
}

/** A finger points up beside the head and then down across the body, the other hand at the hip. */
function disco(): IStagedCase {
  const high: handAt.IPlace = { ...limbs.reach(0.655, 1.034, 0.207), fingers: { x: 0.6, y: 1, z: 0.2 }, palm: AXES.ahead };
  const low: handAt.IPlace = { ...limbs.reach(-0.241, -0.483, 0.517), fingers: { x: -0.8, y: -0.8, z: 0.4 }, palm: AXES.back };
  const waist: handCase.IHand = { at: { ...limbs.reach(0.345, -0.517, 0.103), fingers: { x: -0.6, y: -0.3, z: 1 }, palm: handAt.INWARD }, fingers: FINGERS.eased };
  const sway = { ...danceWay.EIGHT_ASIDE, aside: -0.059, sinks: 0.022 } as const;
  return popped("disco", sway, strokesAt([1, 2, 3, 4, 5, 6, 7, 8].map((n) => [beatAt(POP, n), 0.4 * POP, { hands: { right: { at: n % 2 === 1 ? high : low, fingers: FINGERS.one }, left: waist } }])), [
    ...["beat1", "beat3"].map((when) => bodySeen.past("rightIndexTip", "rightShoulderTop", AXES.up, `dances/${when}`, { least: limbs.arm(0.345) })), bodySeen.past("rightIndexTip", "abdomen", AXES.left, "dances/beat2", { least: 0 }),
  ]);
}

/** Two small hearts of thumb and index before the shoulders, and then a victory sign beside the cheek. */
function chorus(): IStagedCase {
  const heart: fingerBends.IFingers = { Index: [30, 45, 30], Middle: [80, 90, 60], Ring: [80, 90, 60], Little: [80, 90, 60] };
  const hearts: IStroke = {
    hands: onSides({ at: { ...limbs.reach(0.259, 0.345, 0.466), fingers: AXES.up, palm: handAt.INWARD }, fingers: heart }), meets: SIDES.map((side) => [`${side}ThumbPad`, facing(onPart("a", `${side}IndexPad`)), tilted(60)]),
  };
  const sign: IStroke = { hands: { right: { at: { from: "head", ...limbs.reach(0.293, 0.034, 0.207), fingers: AXES.up, palm: AXES.ahead }, fingers: FINGERS.victory }, left: { at: LOW, fingers: FINGERS.eased } } };
  const sway = { ...danceWay.EIGHT_ASIDE, aside: -0.059, sinks: 0.027 } as const;
  return popped("popChorus", sway, strokesAt([0, 4].flatMap((bar) => [[beatAt(POP, bar + 1.5), 0.75 * POP, hearts], [beatAt(POP, bar + 3.5), 0.75 * POP, sign]] as const)), [
    nods(POP, 8, 4),
    ...SIDES.flatMap((side) => [
      bodySeen.past(`${side}Palm`, `${side}ShoulderTop`, AXES.ahead, "gesture/stroke0", { least: limbs.arm(0.259) }), bodySeen.apart(`${side}ThumbTip`, `${side}IndexTip`, "gesture/stroke0", { most: limbs.arm(0.077) }),
    ]),
    bodySeen.past("rightIndexTip", "rightPalm", AXES.up, "gesture/stroke1", { least: limbs.arm(0.138) }), bodySeen.apart("rightPalm", "rightCheek", "gesture/stroke1", { most: limbs.arm(0.344) }),
  ]);
}

/** In each of two bars two hops with both fists over the head and once round on the ball of one foot. */
function celebration(pivot: AutoMovieBodySide): IStagedCase {
  const [seconds, air] = [60 / 124, 0.5] as const;
  const [out, other]: readonly [number, AutoMovieBodySide] = pivot === "left" ? [1, "right"] : [-1, "left"];
  const apex: number = (STAGE_GRAVITY * air * air * seconds * seconds) / 8;
  const hips = (y: number): IAutoMovieMotionPlacing => ({ frame: onPart("a"), in: held(onPart("a"), STAGE_START), place: limbs.legs({ x: 0, y, z: 0 }), facing: 0, spread: { distance: 0.04, angle: 8 } });
  /** Over the ball of the foot that turns, so many degrees toward its side. */
  const round = (degrees: number): IAutoMovieMotionPlacing => ({ ...hips(0.032), place: limbs.legs({ x: 0.097 * out, y: 0.032, z: 0.108 }), facing: degrees > 180 ? out * (degrees - 360) : out * degrees, spread: { distance: 0.05, angle: 12 } });
  const drawn: IAutoMovieMotionPlacing = { frame: onPart("a", `${other}Foot`), in: onPart("a"), place: limbs.legs({ x: -0.086 * out, y: -0.645, z: 0.215 }), spread: { distance: 0.05, angle: 25 } };
  /** A moment of a bar, by its beat. */
  type IMark = readonly [name: string, beat: number, more: Parameters<typeof beat>[2]];
  const bar = (index: number): readonly IMark[] => [
    [`low${index}`, 0.75, { root: hips(-0.097) }], [`beat${4 * index + 1}`, 1, {}], [`apex${index}`, 1 + air / 2, { sets: `beat${4 * index + 1}`, named: SIDES.map((side) => footRaised(side, { y: apex + 0.02 })) }], [`lands${index}`, 1 + air, {}],
    [`sinks${index}`, 1.75, { root: hips(-0.097), sets: `lands${index}` }], [`beat${4 * index + 2}`, 2, {}], [`top${index}`, 2 + air / 2, { sets: `beat${4 * index + 2}`, named: SIDES.map((side) => footRaised(side, { y: apex + 0.02 })) }], [`stands${index}`, 2 + air, {}],
    [`turns${index}`, 2.65, { root: { ...round(15), place: limbs.legs({ x: 0.054 * out, y: -0.022, z: 0.054 }) }, sets: `stands${index}` }], [`beat${4 * index + 3}`, 3, { root: round(90), named: [drawn] }], [`back${index}`, 3.5, { root: round(180), named: [drawn] }],
    [`beat${4 * index + 4}`, 4, { root: round(270), named: [drawn] }], [`closes${index}`, 4.4, { root: hips(-0.022) }],
  ];
  const marks: readonly IMark[] = [0, 1].flatMap((index) => bar(index).map(([name, n, more]): IMark => [name, n + 4 * index, more]));
  const spans = [0, 1].flatMap((index): readonly (readonly [from: string, to: string | null])[] => [
    [index === 0 ? "begin" : `closes${index - 1}`, `beat${4 * index + 1}`], [`lands${index}`, `beat${4 * index + 2}`], [`stands${index}`, `turns${index}`], ...(index === 1 ? [["closes1", null] as const] : []),
  ]);
  const over: handCase.IHand = { at: { ...limbs.reach(0.276, 1.138, 0.138), fingers: AXES.up, palm: AXES.ahead }, fingers: FINGERS.fist };
  const [bent, high]: readonly [handCase.IHand, handCase.IHand] = [{ at: { ...limbs.reach(0.379, 0.31, 0.345), fingers: AXES.up, palm: handAt.INWARD }, fingers: FINGERS.fist }, over];
  return handCase(`dance-celebration-${pivot}`, {
    wears: FACES.grin, strokes: strokesAt([0, 4].flatMap((first) => [
      [beatAt(seconds, first + 0.75), 0, { hands: onSides(bent) }], [beatAt(seconds, first + 1.25), 0, { hands: onSides(high) }], [beatAt(seconds, first + 1.75), 0, { hands: onSides(bent) }], [beatAt(seconds, first + 2.25), 1.75 * seconds, { hands: onSides(high) }],
    ] as const)),
    stands: () => [AutoMovieMotionPassage.course({
      id: "dances", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "begin", to: "low0" }, { bodies: ["a"], from: "stood", to: null }],
      beats: [
        beat("still", 0.3), ...marks.map(([name, n, more], index) => beat(name, beatAt(seconds, n) - (index === 0 ? 0.3 : beatAt(seconds, marks[index - 1]![1])), more)), beat("stood", 0.4, { root: hips(0) }),
      ],
      contacts: [
        ...SIDES.flatMap((side) => FOOT_PARTS.flatMap((part) => spans.map(([from, to]) => footing(`${side}${part}`, {}, { from, to, sets: null })))),
        // The ball of the foot that turns stays between the stand before and the one after.
        ...[0, 1].map((index) => ({
          a: GROUND_TOP, b: onPart("a", `${pivot}ToePads`), hold: { ...keptFrom(at(`dances/turns${index}`)), turnX: OPEN, turnY: OPEN }, from: `turns${index}`, to: `closes${index}`, sets: null,
        })),
      ],
    })],
    also: [
      ...["apex0", "top0", "apex1", "top1"].flatMap((when) => SIDES.map((side) => bodySeen.past(`${side}ToePads`, GROUND_TOP, AXES.up, `dances/${when}`, { least: limbs.leg(0.022) }))),
      bodySeen.past("leftPalm", "crown", AXES.up, "dances/apex0", { least: 0 }), bodySeen.moved(`${pivot}ToePads`, "dances/turns0", "dances/closes0", { most: limbs.leg(0.053) }),
      ...SIDES.flatMap((side) => ["back0", "back1"].map((when) => bodySeen.past(`${side}UpperArm`, `${otherOf(side)}UpperArm`, AXES[otherOf(side)], `dances/${when}`, { least: limbs.leg(0.162) }))),
      bodySeen.past("sternum", "upperBack", AXES[pivot], "dances/beat3", { least: limbs.leg(0.108) }), bodySeen.past("sternum", "upperBack", AXES.ahead, "dances/closes1", { least: limbs.leg(0.108) }), ...closed(),
    ],
  });
}

/** The right foot kicks ahead and comes home, the left one kicks behind and comes home, and the foot that stands swivels on its ball. */
function charleston(): IStagedCase {
  const [seconds, count] = [60 / 200, 8] as const;
  const hips = (y: number, z: number = 0) => ({ root: setCase.hipsAt(limbs.metres({ y, z })) });
  /** The toes of a foot on the ground turn out, and in with a negative angle. */
  const swivels = (side: AutoMovieBodySide, degrees: number): IAutoMovieMotionPlacing =>
    ({ frame: onPart("a", `${side}Foot`), in: held(onPart("a", `${side}Foot`), STAGE_START), facing: degrees * outOf(side), spread: { distance: 0.05, angle: 5 } });
  const both = SIDES.map((side) => swivels(side, -14));
  const homes: IStroke = { hands: onSides({ arm: [5, 85, 13], fingers: FINGERS.flat }) };
  const swung = (ahead: AutoMovieBodySide): IStroke => ({ hands: { [ahead]: { arm: [60, 85, 4], fingers: FINGERS.flat }, [otherOf(ahead)]: { arm: [-35, 85, 4], fingers: FINGERS.flat } } });
  const kicked = (n: number): readonly IAutoMovieMotionPlacing[] => n % 4 === 1
    ? [footRaised("right", limbs.legs({ y: 0.323, z: 0.591 })), swivels("left", 14)] : n % 4 === 3 ? [footRaised("left", limbs.legs({ y: 0.269, z: -0.538 })), swivels("right", 14)] : both;
  const beats: readonly number[] = Array.from({ length: count }, (_, index) => index + 1);
  const [firsts, thirds] = [beats.filter((n) => n % 4 === 1), beats.filter((n) => n % 4 === 3)];
  const pads = (side: AutoMovieBodySide, from: string, to: string | null) => {
    const contact = footing(`${side}ToePads`, {}, { from, to, sets: null });
    return { ...contact, hold: { ...contact.hold, turnY: { type: "open" as const } } };
  };
  return handCase("dance-charleston", {
    strokes: strokesAt(beats.map((n) => [beatAt(seconds, n), 0, n % 2 === 0 ? homes : swung(n % 4 === 1 ? "left" : "right")])),
    stands: () => [AutoMovieMotionPassage.course({
      id: "dances", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "begin", to: "loads" }, { bodies: ["a"], from: "stood", to: null }],
      beats: [
        beat("still", 0.2), beat("loads", OPENS - 0.2 - 0.8 * seconds, { ...hips(-0.04), named: both, sets: "still" }), ...beats.map((n) => beat(`beat${n}`, n === 1 ? 0.8 * seconds : seconds, { ...hips(-0.04, n % 4 === 1 ? -0.03 : n % 4 === 3 ? 0.05 : 0), named: kicked(n) })),
        beat("stood", 0.5, hips(0)),
      ],
      contacts: [
        pads("right", "begin", "loads"), ...firsts.map((n) => pads("right", `beat${n + 1}`, n + 4 > count ? null : `beat${n + 3}`)),
        ...thirds.map((n) => pads("left", n === 3 ? "begin" : `beat${n - 3}`, `beat${n - 1}`)), pads("left", `beat${count}`, null),
        ...SIDES.flatMap((side) => [footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null }), footing(`${side}Heel`, {}, { from: "stood", to: null, sets: `beat${count}` })]),
      ],
    })],
    also: [
      nods(seconds, count, 6), bodySeen.past("rightSole", "leftSole", AXES.ahead, "dances/beat1", { least: limbs.leg(0.28) }), bodySeen.past("rightSole", "leftSole", AXES.ahead, "dances/beat3", { least: limbs.leg(0.28) }), bodySeen.past("leftPalm", "rightPalm", AXES.ahead, "dances/beat1", { least: limbs.arm(0.173) }),
      // The toes point out under a kick and in between two.
      bodySeen.past("leftToePads", "leftHeel", AXES.left, "dances/beat1", { least: limbs.leg(0.022) }), bodySeen.past("leftToePads", "leftHeel", AXES.right, "dances/beat2", { least: limbs.leg(0.022) }), bodySeen.moved("leftToePads", "dances/begin", "dances/beat2", { most: limbs.leg(0.032) }),
    ],
  });
}

const FIRST: IAutoMovieInstantReference = at(STAGE_START.id, OPENS);

/** Hands in the air, before the belly and before the shoulders. */
const AIR: handAt.IPlace = { ...limbs.reach(0.466, 0.948, 0.345), fingers: { x: 0.2, y: 1, z: 0.2 }, palm: handAt.INWARD };
const LOW: handAt.IPlace = { ...limbs.reach(0.345, -0.207, 0.466), fingers: { x: -0.3, y: 0.2, z: 1 }, palm: handAt.INWARD };
const HIGH: handAt.IPlace = { ...limbs.reach(0.328, 0.172, 0.431), fingers: { x: -0.4, y: 1, z: 0.5 }, palm: handAt.INWARD };

/** The middle finger on the thumb, and after it has whipped into the palm. */
const PRESSED: fingerBends.IFingers = { Thumb: [25, 25, 15], Index: [20, 30, 15], Middle: [50, 60, 30], Ring: [80, 90, 60], Little: [80, 90, 60] };
const SNAPPED: fingerBends.IFingers = { ...PRESSED, Thumb: [10, 10, 5], Middle: [85, 85, 50] };
