import type { AutoMovieBodySide, IAutoMovieVector3 } from "@automovie/interface";

import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { armAt } from "./armAt";
import { bodySeen as seen } from "./bodySeen";
import { floorWay } from "./floorWay";
import { footing } from "./footing";
import type { handAt } from "./handAt";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";
import { tilted } from "../../../internal/whole-body/tilted";
import { weightHeld as weight } from "./weightHeld";
import { HANGING } from "../../../internal/whole-body/HANGING";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/** Which side works, and what the case adds to the exercise. */
interface IWork {
  readonly side: AutoMovieBodySide;

  /** Hands with a dumbbell from the first second on. */
  readonly weights?: readonly AutoMovieBodySide[];
}

/**
 * Exercises on both feet, or on one, that go from a start to an effort and back twice: with empty
 * hands, with one dumbbell and with one in each hand.
 *
 * Moment `effort<n>` is the effort of repetition `n`, counted from 1, `held<n>` the end of the
 * rest in it and `back<n>` the end of the way back. All lengths, degrees and seconds are chosen.
 */
export function standingSetCases(): readonly IStagedCase[] {
 return [
    ...Object.keys(ROWS).flatMap((kind) => (ONE_SIDED.includes(kind) ? SIDES : ["right" as const]).map((side) =>
      standingSet(`exercise-row-${kind}${ONE_SIDED.includes(kind) ? `-${side}` : ""}`, kind, { side }))),
    ...["bentOverRow", "curl", "frontRaise", "lateralRaise", "shrug", "tricepsExtension", "kettlebellSwing"].map((kind, index) => {
      const side: AutoMovieBodySide = index % 2 === 0 ? "right" : "left";
      return standingSet(`exercise-load-${kind}`, kind, { side, weights: [side] });
    }),
    ...["calfRaise", "curl", "deadlift", "lateralRaise", "overheadPress", "romanianDeadlift", "shrug"].map((kind) => standingSet(`exercise-pair-${kind}`, kind, { side: "right", weights: SIDES })),
  ];
}

function standingSet(name: string, kind: string, { side, weights = [] }: IWork): IStagedCase {
  const { tempo: [out, stop, back], pause = 0.3, wide = 0, start, passes = [], returns = [], effort, lifts, shows } = ROWS[kind]!(side);
  const way = stanceWay.into(wide === 0 ? { pose: setCase.STANDS } : { by: limbs.legOf("a"), left: { x: wide }, right: { x: -wide }, pose: setCase.STANDS });
  const gripped = (pose: setCase.IPose): setCase.IPose => weights.length === 0 ? pose : {
    ...pose, hands: { ...pose.hands, ...Object.fromEntries(weights.map((hand) => [hand, { ...(pose.hands?.[hand] ?? { at: armAt(...pose.arms) }), fingers: FINGERS.gripped }])) },
  };
  const [first, last]: readonly [setCase.IPose, setCase.IPose] = [gripped(start), gripped(effort)];
  const back2 = (n: number): string => (pause === 0 ? `back${n}` : `rest${n}`);
  const positions: readonly setCase.IPosition[] = [
    ...(wide === 0 ? [] : way.positions.map((position) => ({ ...position, ...gripped({ ...setCase.STANDS, ...position }) }))),
    { ...first, name: "ready", arrives: 0.8 },
    ...setCase.TWICE.flatMap((n): readonly setCase.IPosition[] => [
      ...passes.map((pose, index) => ({ ...gripped(pose), name: `passes${n}${index}`, arrives: out / (passes.length + 1) })), { ...last, name: `effort${n}`, arrives: out / (passes.length + 1) },
      ...(stop === 0 ? [] : [{ ...last, name: `held${n}`, arrives: stop }]), ...returns.map((pose, index) => ({ ...gripped(pose), name: `returns${n}${index}`, arrives: back / (returns.length + 1) })), { ...first, name: `back${n}`, arrives: back / (returns.length + 1) }, ...(pause === 0 ? [] : [{ ...first, name: `rest${n}`, arrives: pause }]),
    ]),
    { ...gripped(setCase.STANDS), name: "stood", arrives: 0.8 },
  ];
  /** When the foot or the heel that comes up is down. A foot is up from the start on, a heel in the effort alone. */
  const spans: readonly (readonly [from: string, to: string | null])[] = lifts === undefined ? [["begin", null]]
    : lifts.since === "ready" ? [["begin", "still"], ["stood", null]]
      : [["begin", "ready"], ["back1", back2(1)], ["back2", null]];
  return setCase(name, {
    positions,
    contacts: wide > 0 ? [...way.contacts, ...way.on(null)] : SIDES.flatMap((foot) => FOOT_PARTS.flatMap((part): readonly IContact[] =>
      lifts === undefined || !lifts.parts.includes(`${foot}${part}`) ? [footing(`${foot}${part}`, {}, { from: "begin", to: null, sets: null })]
        : spans.filter(([from, to]) => from !== to).map(([from, to]) => footing(`${foot}${part}`, {}, { from, to, sets: from === "begin" ? null : from === "stood" ? back2(2) : stop === 0 ? `effort${from.at(-1)}` : `held${from.at(-1)}` })))),
    balanced: [{ bodies: ["a", ...weights], from: wide === 0 ? "begin" : "stance", to: null }],
    beside: (): readonly IPlacedModel[] => weights.map((hand) => weight.dumbbell(hand, 6)),
    also: [...weights.map(weight.inHand), ...setCase.TWICE.flatMap((n) => shows({ start: n === 1 ? "set/ready" : "set/back1", effort: `set/effort${n}`, back: `set/back${n}` }))],
  });
}

/** One exercise. */
interface IRow {
  /** Seconds to the effort, held in it and back. */
  readonly tempo: readonly [number, number, number];

  /** Seconds between two repetitions. 0.3 when absent. */
  readonly pause?: number;

  /** Legs by which each foot stands farther out. */
  readonly wide?: number;

  /** The body at both ends, and between them on the way to the effort and back. */
  readonly start: setCase.IPose;
  readonly passes?: readonly setCase.IPose[];
  readonly returns?: readonly setCase.IPose[];
  readonly effort: setCase.IPose;

  /** Parts of the feet that come up. */
  readonly lifts?: { readonly parts: readonly string[]; readonly since: "ready" | "effort" };

  /** What is seen of a repetition. */
  readonly shows: (when: { readonly start: string; readonly effort: string; readonly back: string }) => setCase.ISeen;
}

const UP: IAutoMovieVector3 = AXES.up;
const AHEAD: IAutoMovieVector3 = AXES.ahead;
const OWN: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const ACROSS: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };

/** Exercises of one side alone. The others work with both. */
const ONE_SIDED: readonly string[] = ["arabesque", "closedHold", "legSwings", "lowBlock", "risingBlock", "thighTrap", "tricepsStretch"];

/** Down until the thighs are level. */
const SQUAT = { hips: limbs.legs({ y: -0.505, z: -0.333 }), chest: limbs.legs({ z: -0.129 }) } as const;

/** The trunk 60 degrees over nearly straight legs, and a little more and deeper before a swing. */
const HINGE = { hips: limbs.legs({ y: -0.048, z: -0.215 }), chest: limbs.legs({ z: 0.075 }) } as const;

/** Both hands at a place, in a shape. */
function hands(at: handAt.IPlace, fingers: Parameters<typeof onSides>[0]["fingers"] = FINGERS.eased): Pick<setCase.IPose, "arms" | "hands"> {
  return { arms: HANGING, hands: onSides({ fingers, at }) };
}

/** An elbow, or another joint, at a place that the chest carries, to the own side, up and ahead. */
function onChest(part: string, side: AutoMovieBodySide, own: number, up: number, ahead: number): IAutoMovieMotionPlacing {
  return { frame: onPart("a", part), in: onPart("a", "chest"), place: { x: own * outOf(side), y: up, z: ahead }, spread: { distance: 0.04, angle: 15 } };
}

/** The chest turned to the left by degrees while the hips face ahead. */
function twisted(degrees: number): IAutoMovieMotionPlacing {
  return { frame: onPart("a", "chest"), in: held(onPart("a", "chest"), STAGE_START), facing: degrees, spread: { distance: 0.04, angle: 6 } };
}

/** An arm goes from hanging to level along a direction, and stays straight. */
function levelled(side: AutoMovieBodySide, along: IAutoMovieVector3, { start, effort, back }: { readonly start: string; readonly effort: string; readonly back: string }): setCase.ISeen {
  return [
    seen.past(`${side}Hand`, `${side}UpperArm`, UP, effort, { least: limbs.arm(-0.206), most: limbs.arm(0.206) }), seen.past(`${side}Palm`, `${side}UpperArm`, along, effort, { least: limbs.arm(0.69) }), seen.bent(`${side}LowerArm`, effort, -2, 20),
    seen.moved(`${side}Palm`, start, effort, { least: limbs.arm(0.69) }, UP), seen.moved(`${side}Palm`, effort, back, { most: limbs.arm(-0.69) }, UP),
  ];
}

function squatted(when: string): setCase.ISeen {
  return SIDES.map((side) => seen.past(`${side}UpperLeg`, `${side}LowerLeg`, UP, when, { least: limbs.leg(-0.129), most: limbs.leg(0.107) }));
}

function hinged(when: string, bends: readonly [number, number] = [5, 35]): setCase.ISeen {
  return [seen.past("neck", "hips", AHEAD, when, { least: limbs.leg(0.323) }), ...SIDES.map((side) => seen.bent(`${side}LowerLeg`, when, ...bends))];
}

/** A straight arm over the head. */
function stretched(when: string): setCase.ISeen {
  return SIDES.flatMap((side) => [seen.past(`${side}Palm`, "crown", UP, when, { least: limbs.arm(0.173) }), seen.bent(`${side}LowerArm`, when, -2, 20)]);
}

const CURLED: handAt.IPlace = { ...limbs.reach(0.379, 0.259, 0.379), fingers: { x: 0, y: 0.7, z: 0.7 }, palm: { x: 0, y: 0.7, z: -0.7 } };
const YOKE: handAt.IPlace = { ...limbs.reach(0.621, 0.414, -0.069), fingers: UP, palm: AHEAD };
const PRESS: handAt.IPlace = { ...limbs.reach(0.517, 0.466, 0.172), fingers: UP, palm: AHEAD };
const AT_HIP: handAt.IPlace = { ...limbs.reach(0.379, -0.345, 0.034), fingers: AHEAD, palm: UP };
const FIST = FINGERS.fist;

const ROWS: Readonly<Record<string, (side: AutoMovieBodySide) => IRow>> = {
  arabesque: (side) => {
    const [o, stands] = [outOf(side), otherOf(side)];
    return {
      tempo: [1, 0.5, 1], start: { ...setCase.STANDS, hips: limbs.legs({ x: -0.086 * o, y: -0.011 }), feet: [floorWay.raised(`${side}Foot`, limbs.legs({ y: 0.172, z: -0.161 }))] },
      effort: {
        hips: limbs.legs({ x: -0.086 * o, y: -0.032, z: -0.086 }), chest: limbs.legs({ x: -0.086 * o, z: 0.129 }), arms: HANGING, feet: [floorWay.raised(`${side}Foot`, limbs.legs({ y: 0.441, z: -0.849 }))],
        hands: { [stands]: { at: { ...limbs.reach(0.345, 0.724, 0.862), fingers: { x: 0, y: 0.4, z: 0.9 }, palm: AXES.down } }, [side]: { at: { ...limbs.reach(1.034, 0.207, -0.345), fingers: { x: 0.9, y: 0, z: -0.4 }, palm: AXES.down } } },
      },
      lifts: { parts: FOOT_PARTS.map((part) => `${side}${part}`), since: "ready" },
      shows: ({ effort }) => [
        seen.past(`${side}Foot`, onPart("ground", "top"), UP, effort, { least: limbs.leg(0.366) }), seen.past(`${side}UpperLeg`, `${side}Heel`, AHEAD, effort, { least: limbs.leg(0.431) }), seen.bent(`${side}LowerLeg`, effort, -2, 15),
        seen.past(`${stands}Palm`, "sternum", UP, effort, { least: limbs.arm(-0.344) }),
      ],
    };
  },
  // Up in front, over the head, and down behind.
  armCircles: () => {
    const low: setCase.IPose = { hips: {}, ...hands(armAt(0, 3)) };
    return {
      tempo: [1, 0, 1], pause: 0, start: low, passes: [{ hips: {}, ...hands(armAt(90, 3)) }],
      effort: { hips: {}, ...hands(armAt(172, 5)) }, returns: [{ hips: {}, ...hands({ ...limbs.reach(1.207, 0.345, -0.414), fingers: { x: 0.9, y: 0, z: -0.45 }, palm: AHEAD }) }],
      shows: ({ start, effort, back }) => SIDES.flatMap((side) => [
        seen.moved(`${side}MiddleTip`, start, effort, { least: limbs.arm(1.552) }, UP), seen.moved(`${side}MiddleTip`, effort, back, { most: limbs.arm(-1.552) }, UP), seen.bent(`${side}LowerArm`, effort, -2, 60), seen.bent(`${side}LowerArm`, back, -2, 60),
      ]),
    };
  },
  backSquat: () => ({
    tempo: [1.5, 0.2, 1.2], start: { hips: {}, ...hands(YOKE) }, effort: { ...SQUAT, ...hands(YOKE) },
    shows: ({ start, effort }) => [...squatted(effort), ...SIDES.flatMap((side) => [seen.apart(`${side}Palm`, "nape", [start, effort], { most: limbs.arm(0.775) }), seen.past("sternum", `${side}Palm`, AHEAD, start, { least: limbs.arm(0.087) })])],
  }),
  bentOverRow: () => ({
    tempo: [0.9, 0.2, 1.1], start: { ...HINGE, chest: limbs.legs({ z: 0.054 }), arms: [55, 5] }, effort: { ...HINGE, chest: limbs.legs({ z: 0.054 }), arms: [-20, 75] },
    shows: ({ start, effort, back }) => [
      seen.moved("neck", effort, back, { most: limbs.leg(0.053) }), ...SIDES.flatMap((side) => [seen.moved(`${side}Palm`, start, effort, { least: limbs.arm(0.345) }, UP), seen.moved(`${side}Palm`, effort, back, { most: limbs.arm(-0.345) }, UP), seen.past(`${side}Elbow`, "lowerBack", UP, effort, { least: limbs.arm(-0.086) })]),
    ],
  }),
  calfRaise: () => ({
    tempo: [0.8, 0.3, 1], start: setCase.STANDS, effort: { hips: limbs.legs({ y: 0.075 }), arms: HANGING }, lifts: { parts: SIDES.map((side) => `${side}Heel`), since: "effort" },
    shows: ({ start, effort, back }) => SIDES.flatMap((side) => [seen.moved(`${side}Heel`, start, effort, { least: limbs.leg(0.054) }, UP), seen.moved(`${side}Heel`, effort, back, { most: limbs.leg(-0.054) }, UP), seen.bent(`${side}LowerLeg`, effort, -5, 12)]),
  }),
  chestStretch: () => ({
    tempo: [1, 1, 1], start: { hips: {}, ...hands({ ...limbs.reach(0.345, 0.31, 0.948), fingers: AHEAD, palm: ACROSS }) },
    effort: { hips: {}, ...hands({ ...limbs.reach(1.207, 0.31, -0.379), fingers: { x: 0.9, y: 0, z: -0.4 }, palm: AHEAD }) },
    shows: ({ start, effort }) => [
      ...SIDES.flatMap((side) => [seen.past("sternum", `${side}Palm`, AHEAD, effort, { least: limbs.arm(0.432) }), seen.moved(`${side}Elbow`, start, effort, { most: limbs.arm(-0.173) }, AHEAD)]), seen.apart("leftPalm", "rightPalm", effort, { least: limbs.arm(0.863) }),
    ],
  }),
  chestTrap: () => ({
    tempo: [0.3, 0.2, 0.5], start: { hips: {}, ...hands({ ...limbs.reach(0.724, -0.086, 0.431), fingers: AHEAD, palm: AXES.down }) },
    effort: { hips: limbs.legs({ y: -0.097, z: 0.054 }), chest: limbs.legs({ z: -0.054 }), ...hands({ ...limbs.reach(0.948, 0.138, 0.345), fingers: { x: 0.4, y: 0.3, z: 0.9 }, palm: AXES.down }) },
    shows: ({ start, effort }) => [seen.past("leftKnee", "sternum", AHEAD, effort, { least: limbs.leg(0.054) }), seen.moved("hips", start, effort, { most: limbs.leg(-0.022) }, UP), seen.apart("leftElbow", "rightElbow", effort, { least: limbs.arm(1.035) })],
  }),
  closedHold: (side) => {
    const offered: AutoMovieBodySide = otherOf(side);
    return {
      tempo: [0.8, 1.5, 0.8], start: setCase.STANDS,
      effort: {
        hips: {}, arms: HANGING,
        hands: {
          [side]: { fingers: FINGERS.eased, at: { ...limbs.reach(0.103, 0.172, 0.655), fingers: { x: -0.85, y: 0.1, z: 0.5 }, palm: { x: -0.5, y: 0, z: -0.85 } } },
          [offered]: { fingers: FINGERS.cupped, at: { ...limbs.reach(1.034, 0.379, 0.483), fingers: { x: 0.6, y: 0.6, z: 0.4 }, palm: AHEAD } },
        },
      },
      shows: ({ effort }) => [
        seen.past(`${side}Palm`, "sternum", AHEAD, effort, { least: limbs.arm(0.259) }), seen.past(`${offered}Palm`, `${offered}UpperArm`, AXES[offered], effort, { least: limbs.arm(0.173) }), seen.past(`${offered}Palm`, "sternum", UP, effort, { least: 0 }),
        ...SIDES.map((hand) => seen.moved(`${hand}Palm`, effort, effort.replace("effort", "held"), { most: limbs.arm(0.051) })),
      ],
    };
  },
  curl: () => ({
    tempo: [1, 0.2, 1.2], start: { hips: {}, ...hands({ ...limbs.reach(0.379, -0.638, 0.034), fingers: AXES.down, palm: AHEAD }) }, effort: { hips: {}, ...hands(CURLED) },
    shows: ({ start, effort, back }) => SIDES.flatMap((side) => [seen.apart(`${side}Palm`, `${side}UpperArm`, effort, { most: limbs.arm(0.465) }), seen.moved(`${side}Elbow`, start, effort, { most: limbs.arm(0.137) }), seen.moved(`${side}Palm`, effort, back, { most: limbs.arm(-0.604) }, UP)]),
  }),
  deadlift: () => ({
    tempo: [1.4, 0.2, 1.4], start: setCase.STANDS, effort: { hips: limbs.legs({ y: -0.409, z: -0.355 }), chest: limbs.legs({ z: -0.075 }), arms: [57, 3] },
    shows: ({ start, effort }) => [
      seen.moved("hips", start, effort, { most: limbs.leg(-0.162) }, UP), ...SIDES.flatMap((side) => [seen.past(`${side}Knee`, `${side}Palm`, UP, effort, { least: limbs.arm(0.035) }), seen.bent(`${side}LowerArm`, effort, -2, 15), seen.past(`${side}Palm`, `${side}LowerLeg`, AHEAD, effort, { least: limbs.arm(-0.431) })]),
    ],
  }),
  frontRaise: () => ({
    tempo: [1, 0.2, 1.2], start: { hips: {}, ...hands({ ...armAt(0, 3), palm: AXES.back }) }, effort: { hips: {}, ...hands({ ...armAt(90, 3), palm: AXES.down }) },
    shows: (when) => SIDES.flatMap((side) => levelled(side, AHEAD, when)),
  }),
  frontSquat: () => {
    const elbows = SIDES.map((side) => onChest(`${side}LowerArm`, side, 0.21, 0.11, 0.25));
    return {
      tempo: [1.5, 0.2, 1.2], start: { hips: {}, arms: [70, 140], feet: elbows }, effort: { ...SQUAT, arms: [70, 140], feet: elbows },
      shows: ({ start, effort }) => [...squatted(effort), ...SIDES.flatMap((side) => [seen.apart(`${side}Palm`, `${side}UpperArm`, [start, effort], { most: limbs.arm(0.517) }), seen.past(`${side}LowerArm`, `${side}UpperArm`, AHEAD, effort, { least: limbs.arm(0.173) })])],
    };
  },
  gobletSquat: () => {
    const cup = hands({ ...limbs.reach(0.103, 0.103, 0.448), fingers: { x: 0, y: 0.8, z: 0.6 }, palm: ACROSS });
    return {
      tempo: [1.5, 0.2, 1.2], start: { hips: {}, ...cup }, effort: { ...SQUAT, ...cup },
      shows: ({ start, effort }) => [...squatted(effort), seen.apart("leftPalm", "rightPalm", [start, effort], { most: limbs.arm(0.431) }), ...SIDES.map((side) => seen.apart(`${side}Palm`, "sternum", [start, effort], { most: limbs.arm(0.603) }))],
    };
  },
  goodMorning: () => ({
    tempo: [1.5, 0.2, 1.3], start: { hips: {}, ...hands(YOKE) }, effort: { ...HINGE, ...hands(YOKE) },
    shows: ({ start, effort }) => [...hinged(effort), ...SIDES.map((side) => seen.apart(`${side}Palm`, "nape", [start, effort], { most: limbs.arm(0.775) }))],
  }),
  // Between the thighs, and up to the height of the chest by a push of the hips.
  kettlebellSwing: () => ({
    tempo: [0.7, 0, 0.7], pause: 0, wide: 0.151, start: { hips: limbs.legs({ y: -0.129, z: -0.269 }), chest: limbs.legs({ z: 0.022 }), ...hands({ ...armAt(30, 5), out: limbs.arm(0.103) }) }, effort: { hips: {}, ...hands({ ...armAt(86, 3), out: limbs.arm(0.103) }) },
    shows: ({ start, effort, back }) => [
      seen.moved("hips", start, effort, { least: limbs.leg(0.054) }, UP),
      ...SIDES.flatMap((side) => [
        seen.past(`${side}Knee`, `${side}Palm`, AHEAD, start, { least: 0 }), seen.past(`${side}Palm`, "sternum", UP, effort, { least: limbs.arm(-0.258) }), seen.bent(`${side}LowerArm`, effort, -2, 20), seen.moved(`${side}Palm`, effort, back, { most: limbs.arm(-0.69) }, UP),
      ]),
    ],
  }),
  lateralRaise: () => ({
    tempo: [1, 0.2, 1.2], start: setCase.STANDS, effort: { hips: {}, ...hands({ ...limbs.reach(1.31, 0.31, 0.069), fingers: OWN, palm: AXES.down }) },
    shows: (when) => SIDES.flatMap((side) => levelled(side, AXES[side], when)),
  }),
  legSwings: (side) => {
    const over = overOther(side);
    return {
      tempo: [0.7, 0, 0.7], pause: 0, start: { hips: over, arms: HANGING, feet: [floorWay.raised(`${side}Foot`, limbs.legs({ y: 0.161, z: -0.323 }))] }, effort: { hips: over, arms: HANGING, feet: [floorWay.raised(`${side}Foot`, limbs.legs({ y: 0.355, z: 0.656 }))] },
      lifts: { parts: FOOT_PARTS.map((part) => `${side}${part}`), since: "ready" },
      shows: ({ start, effort }) => [
        seen.past(`${side}UpperLeg`, `${side}Heel`, AHEAD, start, { least: limbs.leg(0.108) }), seen.past(`${side}Heel`, `${side}UpperLeg`, AHEAD, effort, { least: limbs.leg(0.431) }), seen.bent(`${side}LowerLeg`, start, -2, 20), seen.bent(`${side}LowerLeg`, effort, -2, 20),
      ],
    };
  },
  // From the other shoulder down over the front of the thigh.
  lowBlock: (side) => {
    const rests = restsOther(side);
    return {
      tempo: [0.4, 0.4, 0.5], start: { hips: {}, arms: HANGING, hands: { ...rests, [side]: { fingers: FIST, at: { ...limbs.reach(-0.207, 0.379, 0.31), fingers: { x: -0.7, y: 0.7, z: 0 }, palm: AXES.back } } } },
      effort: { hips: {}, arms: HANGING, hands: { ...rests, [side]: { fingers: FIST, at: { ...limbs.reach(0.259, -0.466, 0.483), fingers: { x: -0.1, y: -0.8, z: 0.6 }, palm: { x: 0, y: -0.6, z: -0.8 } } } } },
      shows: ({ start, effort }) => [
        seen.apart(`${side}Hand`, `${otherOf(side)}UpperArm`, start, { most: limbs.arm(0.603) }), seen.moved(`${side}Hand`, start, effort, { most: limbs.arm(-0.518) }, UP), seen.past(`${side}Hand`, `${side}UpperLeg`, AHEAD, effort, { least: limbs.arm(0.207) }), seen.apart(`${otherOf(side)}Hand`, `${otherOf(side)}UpperLeg`, effort, { most: limbs.arm(0.603) }),
      ],
    };
  },
  overheadPress: () => ({
    tempo: [1, 0.2, 1.2], start: { hips: {}, ...hands(PRESS) }, effort: { hips: {}, ...hands({ ...PRESS, ...limbs.reach(0.345, 1.31, 0.034) }) },
    shows: ({ start, effort, back }) => [...stretched(effort), ...SIDES.flatMap((side) => [seen.apart(`${side}Palm`, `${side}UpperArm`, start, { most: limbs.arm(0.517) }), seen.moved(`${side}Palm`, effort, back, { most: limbs.arm(-0.604) }, UP)])],
  }),
  // From the hip up over the forehead, with the elbow lower and to its own side.
  risingBlock: (side) => {
    const rests = restsOther(side);
    return {
      tempo: [0.4, 0.4, 0.5], start: { hips: {}, arms: HANGING, hands: { ...rests, [side]: { fingers: FIST, at: AT_HIP } } },
      effort: { hips: {}, arms: HANGING, hands: { ...rests, [side]: { fingers: FIST, at: { ...limbs.reach(-0.034, 0.897, 0.466), fingers: { x: -0.9, y: 0.4, z: 0 }, palm: { x: 0.1, y: 0.2, z: 1 } } } } },
      shows: ({ start, effort }) => [
        seen.apart(`${side}Hand`, `${side}UpperLeg`, start, { most: limbs.arm(0.603) }), seen.past(`${side}Hand`, "forehead", UP, effort, { least: 0 }), seen.past(`${side}Hand`, "forehead", AHEAD, effort, { least: limbs.arm(0.087) }),
        seen.past(`${side}Hand`, `${side}LowerArm`, UP, effort, { least: limbs.arm(0.052) }), seen.apart(`${otherOf(side)}Hand`, `${otherOf(side)}UpperLeg`, effort, { most: limbs.arm(0.603) }),
      ],
    };
  },
  romanianDeadlift: () => ({
    tempo: [1.5, 0.2, 1.3], start: setCase.STANDS, effort: { ...HINGE, arms: [60, 3] },
    shows: ({ effort }) => [...hinged(effort), ...SIDES.map((side) => seen.past(`${side}UpperLeg`, `${side}Palm`, UP, effort, { least: limbs.arm(0.259) }))],
  }),
  shrug: () => {
    const hang = armAt(0, 3);
    return {
      tempo: [0.5, 0.3, 0.6], start: { hips: {}, ...hands(hang) }, effort: { hips: {}, ...hands({ ...hang, up: { ...hang.up, share: hang.up.share + 0.078 } }), feet: SIDES.map((side) => floorWay.raised(`${side}UpperArm`, limbs.legs({ y: 1.586 }))) },
      shows: ({ start, effort, back }) => SIDES.flatMap((side) => [seen.moved(`${side}UpperArm`, start, effort, { least: limbs.leg(0.022) }, UP), seen.moved(`${side}UpperArm`, effort, back, { most: limbs.leg(-0.022) }, UP), seen.bent(`${side}LowerArm`, effort, -2, 15)]),
    };
  },
  // The hips sink with the weight on one foot as the chest turns to it, and then on the other one.
  streetRock: () => ({
    tempo: [0.4, 0, 0.4], pause: 0, start: { hips: limbs.legs({ x: 0.054, y: -0.032 }), arms: [10, 70], feet: [twisted(18)] }, passes: [{ hips: limbs.legs({ y: -0.011 }), arms: [0, 70], feet: [twisted(0)] }], effort: { hips: limbs.legs({ x: -0.054, y: -0.032 }), arms: [10, 70], feet: [twisted(-18)] },
    shows: ({ start, effort }) => [seen.turned("chest", "hips", start, { least: 12, most: 24 }), seen.turned("chest", "hips", effort, { least: -24, most: -12 }), seen.moved("hips", start, effort, { most: limbs.leg(-0.065) }, AXES.left)],
  }),
  thighTrap: (side) => {
    const over = overOther(side);
    return {
      tempo: [0.4, 0.2, 0.5], start: { hips: over, arms: HANGING }, effort: { hips: over, arms: [15, 20], feet: [floorWay.raised(`${side}Foot`, limbs.legs({ y: 0.559, z: 0.409 }))] },
      lifts: { parts: FOOT_PARTS.map((part) => `${side}${part}`), since: "effort" },
      shows: ({ start, effort }) => [seen.past(`${side}LowerLeg`, `${side}UpperLeg`, UP, effort, { least: limbs.leg(-0.107), most: limbs.leg(0.107) }), seen.moved(`${side}Foot`, start, effort, { least: limbs.leg(0.323) }, UP)],
    };
  },
  // The forearms fold behind the head under upper arms that stay up.
  tricepsExtension: () => ({
    tempo: [1, 0.2, 1.2], start: { hips: {}, arms: [170, 115] }, effort: { hips: {}, arms: [172, 5] },
    shows: ({ start, effort, back }) => [...stretched(effort), ...SIDES.flatMap((side) => [seen.past("headBack", `${side}Palm`, AHEAD, start, { least: 0 }), seen.past(`${side}Elbow`, "crown", UP, start, { least: limbs.arm(-0.172) }), seen.moved(`${side}Palm`, effort, back, { most: limbs.arm(-0.345) }, UP)])],
  }),
  tricepsStretch: (side) => ({
    tempo: [1, 1.5, 1], start: setCase.STANDS,
    effort: {
      hips: {}, arms: HANGING, hands: { [side]: { fingers: FINGERS.flat }, [otherOf(side)]: { fingers: FINGERS.cupped } }, feet: [onChest(`${side}LowerArm`, side, 0.16, 0.45, -0.02)],
      meets: [[`${side}Palm`, facing(shifted(onPart("a", "upperBack"), { x: 0.04 * outOf(side) })), tilted(35)], [`${otherOf(side)}Palm`, facing(onPart("a", `${side}Elbow`)), tilted(60)]],
    },
    shows: ({ effort }) => [seen.apart(`${side}Palm`, "upperBack", [effort, effort.replace("effort", "held")], { most: limbs.arm(0.172) }), seen.apart(`${otherOf(side)}Palm`, `${side}Elbow`, effort, { most: limbs.arm(0.137) }), seen.past(`${side}Elbow`, "nape", UP, effort, { least: limbs.arm(0.087) })],
  }),
};

/** The hips over the foot that stays while this side is in the air. */
function overOther(side: AutoMovieBodySide) {
  return limbs.legs({ x: -0.086 * outOf(side), y: -0.011 });
}

/** The hand that does not work, as a fist at the hip. */
function restsOther(side: AutoMovieBodySide) {
  return { [otherOf(side)]: { fingers: FIST, at: AT_HIP } };
}
