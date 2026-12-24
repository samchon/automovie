import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";

import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { armAt } from "./armAt";
import { bodySeen as seen } from "./bodySeen";
import { floorWay } from "./floorWay";
import { footing } from "./footing";
import type { handAt } from "./handAt";
import { onSides } from "./onSides";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";
import { tilted } from "../../../internal/whole-body/tilted";
import { weightHeld as weight } from "./weightHeld";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IPose = Omit<setCase.IPosition, "name" | "arrives">;
type ISeen = NonNullable<setCase.ISet["also"]>;

/** Which side works, and what the case adds to the exercise. */
interface IWork {
  readonly side: AutoMovieHumanSide;

  /** Hands with a dumbbell from the first second on. */
  readonly weights?: readonly AutoMovieHumanSide[];
}

/**
 * Exercises on both feet, or on one, that go from a start to an effort and back twice: with empty
 * hands, with one dumbbell and with one in each hand.
 *
 * Moment `effort<n>` is the effort of repetition `n`, counted from 1, `held<n>` the end of the
 * rest in it and `back<n>` the end of the way back. All metres, degrees and seconds are chosen for
 * the grown person of the cases.
 */
export function standingSetCases(): readonly IStagedCase[] {
 return [
    ...Object.keys(ROWS).flatMap((kind) => (ONE_SIDED.includes(kind) ? SIDES : ["right" as const]).map((side) =>
      standingSet(`exercise-row-${kind}${ONE_SIDED.includes(kind) ? `-${side}` : ""}`, kind, { side }))),
    ...["bentOverRow", "curl", "frontRaise", "lateralRaise", "shrug", "tricepsExtension", "kettlebellSwing"].map((kind, index) => {
      const side: AutoMovieHumanSide = index % 2 === 0 ? "right" : "left";
      return standingSet(`exercise-load-${kind}`, kind, { side, weights: [side] });
    }),
    ...["calfRaise", "curl", "deadlift", "lateralRaise", "overheadPress", "romanianDeadlift", "shrug"].map((kind) => standingSet(`exercise-pair-${kind}`, kind, { side: "right", weights: SIDES })),
  ];
}

function standingSet(name: string, kind: string, { side, weights = [] }: IWork): IStagedCase {
  const { tempo: [out, stop, back], pause = 0.3, wide = 0, start, passes = [], returns = [], effort, lifts, shows } = ROWS[kind]!(side);
  const way = stanceWay.into(wide === 0 ? { pose: STANDS } : { left: { x: wide }, right: { x: -wide }, pose: STANDS });
  const gripped = (pose: IPose): IPose => weights.length === 0 ? pose : {
    ...pose, hands: { ...pose.hands, ...Object.fromEntries(weights.map((hand) => [hand, { ...(pose.hands?.[hand] ?? { at: armAt(...pose.arms) }), fingers: FINGERS.gripped }])) },
  };
  const [first, last]: readonly [IPose, IPose] = [gripped(start), gripped(effort)];
  const back2 = (n: number): string => (pause === 0 ? `back${n}` : `rest${n}`);
  const positions: readonly setCase.IPosition[] = [
    ...(wide === 0 ? [] : way.positions.map((position) => ({ ...position, ...gripped({ ...STANDS, ...position }) }))),
    { ...first, name: "ready", arrives: 0.8 },
    ...TWICE.flatMap((n): readonly setCase.IPosition[] => [
      ...passes.map((pose, index) => ({ ...gripped(pose), name: `passes${n}${index}`, arrives: out / (passes.length + 1) })), { ...last, name: `effort${n}`, arrives: out / (passes.length + 1) },
      ...(stop === 0 ? [] : [{ ...last, name: `held${n}`, arrives: stop }]), ...returns.map((pose, index) => ({ ...gripped(pose), name: `returns${n}${index}`, arrives: back / (returns.length + 1) })), { ...first, name: `back${n}`, arrives: back / (returns.length + 1) }, ...(pause === 0 ? [] : [{ ...first, name: `rest${n}`, arrives: pause }]),
    ]),
    { ...gripped(STANDS), name: "stood", arrives: 0.8 },
  ];
  /** When the foot or the heel that comes up is down. A foot is up from the start on, a heel in the effort alone. */
  const spans: readonly (readonly [from: string, to: string | null])[] = lifts === undefined ? [["begin", null]]
    : lifts.since === "ready" ? [["begin", "still"], ["stood", null]]
      : [["begin", "ready"], ["back1", back2(1)], ["back2", null]];
  return setCase(name, {
    positions,
    contacts: wide > 0 ? [...way.contacts, ...way.on(null)] : SIDES.flatMap((foot) => PARTS.flatMap((part): readonly IContact[] =>
      lifts === undefined || !lifts.parts.includes(`${foot}${part}`) ? [footing(`${foot}${part}`, {}, { from: "begin", to: null, sets: null })]
        : spans.filter(([from, to]) => from !== to).map(([from, to]) => footing(`${foot}${part}`, {}, { from, to, sets: from === "begin" ? null : from === "stood" ? back2(2) : stop === 0 ? `effort${from.at(-1)}` : `held${from.at(-1)}` })))),
    balanced: [{ bodies: ["a", ...weights], from: wide === 0 ? "begin" : "stance", to: null }],
    beside: (): readonly IPlacedModel[] => weights.map((hand) => weight.dumbbell(hand, 6)),
    also: [...weights.map(weight.inHand), ...TWICE.flatMap((n) => shows({ start: n === 1 ? "set/ready" : "set/back1", effort: `set/effort${n}`, back: `set/back${n}` }))],
  });
}

/** One exercise. */
interface IRow {
  /** Seconds to the effort, held in it and back. */
  readonly tempo: readonly [number, number, number];

  /** Seconds between two repetitions. 0.3 when absent. */
  readonly pause?: number;

  /** Metres by which each foot stands farther out. */
  readonly wide?: number;

  /** The body at both ends, and between them on the way to the effort and back. */
  readonly start: IPose;
  readonly passes?: readonly IPose[];
  readonly returns?: readonly IPose[];
  readonly effort: IPose;

  /** Parts of the feet that come up. */
  readonly lifts?: { readonly parts: readonly string[]; readonly since: "ready" | "effort" };

  /** What is seen of a repetition. */
  readonly shows: (when: { readonly start: string; readonly effort: string; readonly back: string }) => ISeen;
}

const UP: IAutoMovieVector3 = seen.UP;
const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
const AHEAD: IAutoMovieVector3 = seen.AHEAD;
const OWN: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const ACROSS: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };

/** Exercises of one side alone. The others work with both. */
const ONE_SIDED: readonly string[] = ["arabesque", "closedHold", "legSwings", "lowBlock", "risingBlock", "thighTrap", "tricepsStretch"];

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const PARTS = ["Heel", "ToePads"] as const;
const TWICE: readonly number[] = [1, 2];
const LOOSE = [0, 5] as const;
const STANDS = { hips: {}, arms: LOOSE } as const satisfies IPose;

/** Down until the thighs are level. */
const SQUAT = { hips: { y: -0.47, z: -0.31 }, chest: { z: -0.12 } } as const;

/** The trunk 60 degrees over nearly straight legs, and a little more and deeper before a swing. */
const HINGE = { hips: { y: -0.045, z: -0.2 }, chest: { z: 0.07 } } as const;

function out(side: AutoMovieHumanSide): number {
  return side === "left" ? 1 : -1;
}

function other(side: AutoMovieHumanSide): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}

/** Both hands at a place, in a shape. */
function hands(at: handAt.IPlace, fingers: Parameters<typeof onSides>[0]["fingers"] = FINGERS.eased): Pick<IPose, "arms" | "hands"> {
  return { arms: LOOSE, hands: onSides({ fingers, at }) };
}

/** An elbow, or another joint, at a place that the chest carries, to the own side, up and ahead. */
function onChest(part: string, side: AutoMovieHumanSide, own: number, up: number, ahead: number): IAutoMovieMotionPlacing {
  return { frame: onPart("a", part), in: onPart("a", "chest"), place: { x: own * out(side), y: up, z: ahead }, spread: { distance: 0.04, angle: 15 } };
}

/** The chest turned to the left by degrees while the hips face ahead. */
function twisted(degrees: number): IAutoMovieMotionPlacing {
  return { frame: onPart("a", "chest"), in: held(onPart("a", "chest"), STAGE_START), facing: degrees, spread: { distance: 0.04, angle: 6 } };
}

/** An arm goes from hanging to level along a direction, and stays straight. */
function levelled(side: AutoMovieHumanSide, along: IAutoMovieVector3, { start, effort, back }: { readonly start: string; readonly effort: string; readonly back: string }): ISeen {
  return [
    seen.past(`${side}Hand`, `${side}UpperArm`, UP, effort, { least: -0.12, most: 0.12 }), seen.past(`${side}Palm`, `${side}UpperArm`, along, effort, { least: 0.4 }), seen.bent(`${side}LowerArm`, effort, -2, 20),
    seen.moved(`${side}Palm`, start, effort, { least: 0.4 }, UP), seen.moved(`${side}Palm`, effort, back, { most: -0.4 }, UP),
  ];
}

function squatted(when: string): ISeen {
  return SIDES.map((side) => seen.past(`${side}UpperLeg`, `${side}LowerLeg`, UP, when, { least: -0.12, most: 0.1 }));
}

function hinged(when: string, bends: readonly [number, number] = [5, 35]): ISeen {
  return [seen.past("neck", "hips", AHEAD, when, { least: 0.3 }), ...SIDES.map((side) => seen.bent(`${side}LowerLeg`, when, ...bends))];
}

/** A straight arm over the head. */
function stretched(when: string): ISeen {
  return SIDES.flatMap((side) => [seen.past(`${side}Palm`, "crown", UP, when, { least: 0.1 }), seen.bent(`${side}LowerArm`, when, -2, 20)]);
}

const CURLED: handAt.IPlace = { out: 0.22, up: 0.15, ahead: 0.22, fingers: { x: 0, y: 0.7, z: 0.7 }, palm: { x: 0, y: 0.7, z: -0.7 } };
const YOKE: handAt.IPlace = { out: 0.36, up: 0.24, ahead: -0.04, fingers: UP, palm: AHEAD };
const PRESS: handAt.IPlace = { out: 0.3, up: 0.27, ahead: 0.1, fingers: UP, palm: AHEAD };
const AT_HIP: handAt.IPlace = { out: 0.22, up: -0.2, ahead: 0.02, fingers: AHEAD, palm: UP };
const FIST = FINGERS.fist;

const ROWS: Readonly<Record<string, (side: AutoMovieHumanSide) => IRow>> = {
  arabesque: (side) => {
    const [o, stands] = [out(side), other(side)];
    return {
      tempo: [1, 0.5, 1], start: { ...STANDS, hips: { x: -0.08 * o, y: -0.01 }, feet: [floorWay.raised(`${side}Foot`, { y: 0.16, z: -0.15 })] },
      effort: {
        hips: { x: -0.08 * o, y: -0.03, z: -0.08 }, chest: { x: -0.08 * o, z: 0.12 }, arms: LOOSE, feet: [floorWay.raised(`${side}Foot`, { y: 0.41, z: -0.79 })],
        hands: { [stands]: { at: { out: 0.2, up: 0.42, ahead: 0.5, fingers: { x: 0, y: 0.4, z: 0.9 }, palm: DOWN } }, [side]: { at: { out: 0.6, up: 0.12, ahead: -0.2, fingers: { x: 0.9, y: 0, z: -0.4 }, palm: DOWN } } },
      },
      lifts: { parts: PARTS.map((part) => `${side}${part}`), since: "ready" },
      shows: ({ effort }) => [
        seen.past(`${side}Foot`, onPart("ground", "top"), UP, effort, { least: 0.34 }), seen.past(`${side}UpperLeg`, `${side}Heel`, AHEAD, effort, { least: 0.4 }), seen.bent(`${side}LowerLeg`, effort, -2, 15),
        seen.past(`${stands}Palm`, "sternum", UP, effort, { least: -0.2 }),
      ],
    };
  },
  // Up in front, over the head, and down behind.
  armCircles: () => {
    const low: IPose = { hips: {}, ...hands(armAt(0, 3)) };
    return {
      tempo: [1, 0, 1], pause: 0, start: low, passes: [{ hips: {}, ...hands(armAt(90, 3)) }],
      effort: { hips: {}, ...hands(armAt(172, 5)) }, returns: [{ hips: {}, ...hands({ out: 0.7, up: 0.2, ahead: -0.24, fingers: { x: 0.9, y: 0, z: -0.45 }, palm: AHEAD }) }],
      shows: ({ start, effort, back }) => SIDES.flatMap((side) => [
        seen.moved(`${side}MiddleTip`, start, effort, { least: 0.9 }, UP), seen.moved(`${side}MiddleTip`, effort, back, { most: -0.9 }, UP), seen.bent(`${side}LowerArm`, effort, -2, 60), seen.bent(`${side}LowerArm`, back, -2, 60),
      ]),
    };
  },
  backSquat: () => ({
    tempo: [1.5, 0.2, 1.2], start: { hips: {}, ...hands(YOKE) }, effort: { ...SQUAT, ...hands(YOKE) },
    shows: ({ start, effort }) => [...squatted(effort), ...SIDES.flatMap((side) => [seen.apart(`${side}Palm`, "nape", [start, effort], { most: 0.45 }), seen.past("sternum", `${side}Palm`, AHEAD, start, { least: 0.05 })])],
  }),
  bentOverRow: () => ({
    tempo: [0.9, 0.2, 1.1], start: { ...HINGE, chest: { z: 0.05 }, arms: [55, 5] }, effort: { ...HINGE, chest: { z: 0.05 }, arms: [-20, 75] },
    shows: ({ start, effort, back }) => [
      seen.moved("neck", effort, back, { most: 0.05 }), ...SIDES.flatMap((side) => [seen.moved(`${side}Palm`, start, effort, { least: 0.2 }, UP), seen.moved(`${side}Palm`, effort, back, { most: -0.2 }, UP), seen.past(`${side}Elbow`, "lowerBack", UP, effort, { least: -0.05 })]),
    ],
  }),
  calfRaise: () => ({
    tempo: [0.8, 0.3, 1], start: STANDS, effort: { hips: { y: 0.07 }, arms: LOOSE }, lifts: { parts: SIDES.map((side) => `${side}Heel`), since: "effort" },
    shows: ({ start, effort, back }) => SIDES.flatMap((side) => [seen.moved(`${side}Heel`, start, effort, { least: 0.05 }, UP), seen.moved(`${side}Heel`, effort, back, { most: -0.05 }, UP), seen.bent(`${side}LowerLeg`, effort, -5, 12)]),
  }),
  chestStretch: () => ({
    tempo: [1, 1, 1], start: { hips: {}, ...hands({ out: 0.2, up: 0.18, ahead: 0.55, fingers: AHEAD, palm: ACROSS }) },
    effort: { hips: {}, ...hands({ out: 0.7, up: 0.18, ahead: -0.22, fingers: { x: 0.9, y: 0, z: -0.4 }, palm: AHEAD }) },
    shows: ({ start, effort }) => [
      ...SIDES.flatMap((side) => [seen.past("sternum", `${side}Palm`, AHEAD, effort, { least: 0.25 }), seen.moved(`${side}Elbow`, start, effort, { most: -0.1 }, AHEAD)]), seen.apart("leftPalm", "rightPalm", effort, { least: 0.5 }),
    ],
  }),
  chestTrap: () => ({
    tempo: [0.3, 0.2, 0.5], start: { hips: {}, ...hands({ out: 0.42, up: -0.05, ahead: 0.25, fingers: AHEAD, palm: DOWN }) },
    effort: { hips: { y: -0.09, z: 0.05 }, chest: { z: -0.05 }, ...hands({ out: 0.55, up: 0.08, ahead: 0.2, fingers: { x: 0.4, y: 0.3, z: 0.9 }, palm: DOWN }) },
    shows: ({ start, effort }) => [seen.past("leftKnee", "sternum", AHEAD, effort, { least: 0.05 }), seen.moved("hips", start, effort, { most: -0.02 }, UP), seen.apart("leftElbow", "rightElbow", effort, { least: 0.6 })],
  }),
  closedHold: (side) => {
    const offered: AutoMovieHumanSide = other(side);
    return {
      tempo: [0.8, 1.5, 0.8], start: STANDS,
      effort: {
        hips: {}, arms: LOOSE,
        hands: {
          [side]: { fingers: FINGERS.eased, at: { out: 0.06, up: 0.1, ahead: 0.38, fingers: { x: -0.85, y: 0.1, z: 0.5 }, palm: { x: -0.5, y: 0, z: -0.85 } } },
          [offered]: { fingers: FINGERS.cupped, at: { out: 0.6, up: 0.22, ahead: 0.28, fingers: { x: 0.6, y: 0.6, z: 0.4 }, palm: AHEAD } },
        },
      },
      shows: ({ effort }) => [
        seen.past(`${side}Palm`, "sternum", AHEAD, effort, { least: 0.15 }), seen.past(`${offered}Palm`, `${offered}UpperArm`, { x: out(offered), y: 0, z: 0 }, effort, { least: 0.1 }), seen.past(`${offered}Palm`, "sternum", UP, effort, { least: 0 }),
        ...SIDES.map((hand) => seen.moved(`${hand}Palm`, effort, effort.replace("effort", "held"), { most: 0.03 })),
      ],
    };
  },
  curl: () => ({
    tempo: [1, 0.2, 1.2], start: { hips: {}, ...hands({ out: 0.22, up: -0.37, ahead: 0.02, fingers: DOWN, palm: AHEAD }) }, effort: { hips: {}, ...hands(CURLED) },
    shows: ({ start, effort, back }) => SIDES.flatMap((side) => [seen.apart(`${side}Palm`, `${side}UpperArm`, effort, { most: 0.27 }), seen.moved(`${side}Elbow`, start, effort, { most: 0.08 }), seen.moved(`${side}Palm`, effort, back, { most: -0.35 }, UP)]),
  }),
  deadlift: () => ({
    tempo: [1.4, 0.2, 1.4], start: STANDS, effort: { hips: { y: -0.38, z: -0.33 }, chest: { z: -0.07 }, arms: [57, 3] },
    shows: ({ start, effort }) => [
      seen.moved("hips", start, effort, { most: -0.15 }, UP), ...SIDES.flatMap((side) => [seen.past(`${side}Knee`, `${side}Palm`, UP, effort, { least: 0.02 }), seen.bent(`${side}LowerArm`, effort, -2, 15), seen.past(`${side}Palm`, `${side}LowerLeg`, AHEAD, effort, { least: -0.25 })]),
    ],
  }),
  frontRaise: () => ({
    tempo: [1, 0.2, 1.2], start: { hips: {}, ...hands({ ...armAt(0, 3), palm: { x: 0, y: 0, z: -1 } }) }, effort: { hips: {}, ...hands({ ...armAt(90, 3), palm: DOWN }) },
    shows: (when) => SIDES.flatMap((side) => levelled(side, AHEAD, when)),
  }),
  frontSquat: () => {
    const elbows = SIDES.map((side) => onChest(`${side}LowerArm`, side, 0.21, 0.11, 0.25));
    return {
      tempo: [1.5, 0.2, 1.2], start: { hips: {}, arms: [70, 140], feet: elbows }, effort: { ...SQUAT, arms: [70, 140], feet: elbows },
      shows: ({ start, effort }) => [...squatted(effort), ...SIDES.flatMap((side) => [seen.apart(`${side}Palm`, `${side}UpperArm`, [start, effort], { most: 0.3 }), seen.past(`${side}LowerArm`, `${side}UpperArm`, AHEAD, effort, { least: 0.1 })])],
    };
  },
  gobletSquat: () => {
    const cup = hands({ out: 0.06, up: 0.06, ahead: 0.26, fingers: { x: 0, y: 0.8, z: 0.6 }, palm: ACROSS });
    return {
      tempo: [1.5, 0.2, 1.2], start: { hips: {}, ...cup }, effort: { ...SQUAT, ...cup },
      shows: ({ start, effort }) => [...squatted(effort), seen.apart("leftPalm", "rightPalm", [start, effort], { most: 0.25 }), ...SIDES.map((side) => seen.apart(`${side}Palm`, "sternum", [start, effort], { most: 0.35 }))],
    };
  },
  goodMorning: () => ({
    tempo: [1.5, 0.2, 1.3], start: { hips: {}, ...hands(YOKE) }, effort: { ...HINGE, ...hands(YOKE) },
    shows: ({ start, effort }) => [...hinged(effort), ...SIDES.map((side) => seen.apart(`${side}Palm`, "nape", [start, effort], { most: 0.45 }))],
  }),
  // Between the thighs, and up to the height of the chest by a push of the hips.
  kettlebellSwing: () => ({
    tempo: [0.7, 0, 0.7], pause: 0, wide: 0.14, start: { hips: { y: -0.12, z: -0.25 }, chest: { z: 0.02 }, ...hands({ ...armAt(30, 5), out: 0.06 }) }, effort: { hips: {}, ...hands({ ...armAt(86, 3), out: 0.06 }) },
    shows: ({ start, effort, back }) => [
      seen.moved("hips", start, effort, { least: 0.05 }, UP),
      ...SIDES.flatMap((side) => [
        seen.past(`${side}Knee`, `${side}Palm`, AHEAD, start, { least: 0 }), seen.past(`${side}Palm`, "sternum", UP, effort, { least: -0.15 }), seen.bent(`${side}LowerArm`, effort, -2, 20), seen.moved(`${side}Palm`, effort, back, { most: -0.4 }, UP),
      ]),
    ],
  }),
  lateralRaise: () => ({
    tempo: [1, 0.2, 1.2], start: STANDS, effort: { hips: {}, ...hands({ out: 0.76, up: 0.18, ahead: 0.04, fingers: OWN, palm: DOWN }) },
    shows: (when) => SIDES.flatMap((side) => levelled(side, { x: out(side), y: 0, z: 0 }, when)),
  }),
  legSwings: (side) => {
    const over = { x: -0.08 * out(side), y: -0.01 } as const;
    return {
      tempo: [0.7, 0, 0.7], pause: 0, start: { hips: over, arms: LOOSE, feet: [floorWay.raised(`${side}Foot`, { y: 0.15, z: -0.3 })] }, effort: { hips: over, arms: LOOSE, feet: [floorWay.raised(`${side}Foot`, { y: 0.33, z: 0.61 })] },
      lifts: { parts: PARTS.map((part) => `${side}${part}`), since: "ready" },
      shows: ({ start, effort }) => [
        seen.past(`${side}UpperLeg`, `${side}Heel`, AHEAD, start, { least: 0.1 }), seen.past(`${side}Heel`, `${side}UpperLeg`, AHEAD, effort, { least: 0.4 }), seen.bent(`${side}LowerLeg`, start, -2, 20), seen.bent(`${side}LowerLeg`, effort, -2, 20),
      ],
    };
  },
  // From the other shoulder down over the front of the thigh.
  lowBlock: (side) => {
    const rests = { [other(side)]: { fingers: FIST, at: AT_HIP } };
    return {
      tempo: [0.4, 0.4, 0.5], start: { hips: {}, arms: LOOSE, hands: { ...rests, [side]: { fingers: FIST, at: { out: -0.12, up: 0.22, ahead: 0.18, fingers: { x: -0.7, y: 0.7, z: 0 }, palm: { x: 0, y: 0, z: -1 } } } } },
      effort: { hips: {}, arms: LOOSE, hands: { ...rests, [side]: { fingers: FIST, at: { out: 0.15, up: -0.27, ahead: 0.28, fingers: { x: -0.1, y: -0.8, z: 0.6 }, palm: { x: 0, y: -0.6, z: -0.8 } } } } },
      shows: ({ start, effort }) => [
        seen.apart(`${side}Hand`, `${other(side)}UpperArm`, start, { most: 0.35 }), seen.moved(`${side}Hand`, start, effort, { most: -0.3 }, UP), seen.past(`${side}Hand`, `${side}UpperLeg`, AHEAD, effort, { least: 0.12 }), seen.apart(`${other(side)}Hand`, `${other(side)}UpperLeg`, effort, { most: 0.35 }),
      ],
    };
  },
  overheadPress: () => ({
    tempo: [1, 0.2, 1.2], start: { hips: {}, ...hands(PRESS) }, effort: { hips: {}, ...hands({ ...PRESS, out: 0.2, up: 0.76, ahead: 0.02 }) },
    shows: ({ start, effort, back }) => [...stretched(effort), ...SIDES.flatMap((side) => [seen.apart(`${side}Palm`, `${side}UpperArm`, start, { most: 0.3 }), seen.moved(`${side}Palm`, effort, back, { most: -0.35 }, UP)])],
  }),
  // From the hip up over the forehead, with the elbow lower and to its own side.
  risingBlock: (side) => {
    const rests = { [other(side)]: { fingers: FIST, at: AT_HIP } };
    return {
      tempo: [0.4, 0.4, 0.5], start: { hips: {}, arms: LOOSE, hands: { ...rests, [side]: { fingers: FIST, at: AT_HIP } } },
      effort: { hips: {}, arms: LOOSE, hands: { ...rests, [side]: { fingers: FIST, at: { out: -0.02, up: 0.52, ahead: 0.27, fingers: { x: -0.9, y: 0.4, z: 0 }, palm: { x: 0.1, y: 0.2, z: 1 } } } } },
      shows: ({ start, effort }) => [
        seen.apart(`${side}Hand`, `${side}UpperLeg`, start, { most: 0.35 }), seen.past(`${side}Hand`, "forehead", UP, effort, { least: 0 }), seen.past(`${side}Hand`, "forehead", AHEAD, effort, { least: 0.05 }),
        seen.past(`${side}Hand`, `${side}LowerArm`, UP, effort, { least: 0.03 }), seen.apart(`${other(side)}Hand`, `${other(side)}UpperLeg`, effort, { most: 0.35 }),
      ],
    };
  },
  romanianDeadlift: () => ({
    tempo: [1.5, 0.2, 1.3], start: STANDS, effort: { ...HINGE, arms: [60, 3] },
    shows: ({ effort }) => [...hinged(effort), ...SIDES.map((side) => seen.past(`${side}UpperLeg`, `${side}Palm`, UP, effort, { least: 0.15 }))],
  }),
  shrug: () => {
    const hang: handAt.IPlace<number> = armAt(0, 3);
    return {
      tempo: [0.5, 0.3, 0.6], start: { hips: {}, ...hands(hang) }, effort: { hips: {}, ...hands({ ...hang, up: hang.up + 0.045 }), feet: SIDES.map((side) => floorWay.raised(`${side}UpperArm`, { y: 1.475 })) },
      shows: ({ start, effort, back }) => SIDES.flatMap((side) => [seen.moved(`${side}UpperArm`, start, effort, { least: 0.02 }, UP), seen.moved(`${side}UpperArm`, effort, back, { most: -0.02 }, UP), seen.bent(`${side}LowerArm`, effort, -2, 15)]),
    };
  },
  // The hips sink with the weight on one foot as the chest turns to it, and then on the other one.
  streetRock: () => ({
    tempo: [0.4, 0, 0.4], pause: 0, start: { hips: { x: 0.05, y: -0.03 }, arms: [10, 70], feet: [twisted(18)] }, passes: [{ hips: { y: -0.01 }, arms: [0, 70], feet: [twisted(0)] }], effort: { hips: { x: -0.05, y: -0.03 }, arms: [10, 70], feet: [twisted(-18)] },
    shows: ({ start, effort }) => [seen.turned("chest", "hips", start, { least: 12, most: 24 }), seen.turned("chest", "hips", effort, { least: -24, most: -12 }), seen.moved("hips", start, effort, { most: -0.06 }, seen.LEFT)],
  }),
  thighTrap: (side) => {
    const over = { x: -0.08 * out(side), y: -0.01 } as const;
    return {
      tempo: [0.4, 0.2, 0.5], start: { hips: over, arms: LOOSE }, effort: { hips: over, arms: [15, 20], feet: [floorWay.raised(`${side}Foot`, { y: 0.52, z: 0.38 })] },
      lifts: { parts: PARTS.map((part) => `${side}${part}`), since: "effort" },
      shows: ({ start, effort }) => [seen.past(`${side}LowerLeg`, `${side}UpperLeg`, UP, effort, { least: -0.1, most: 0.1 }), seen.moved(`${side}Foot`, start, effort, { least: 0.3 }, UP)],
    };
  },
  // The forearms fold behind the head under upper arms that stay up.
  tricepsExtension: () => ({
    tempo: [1, 0.2, 1.2], start: { hips: {}, arms: [170, 115] }, effort: { hips: {}, arms: [172, 5] },
    shows: ({ start, effort, back }) => [...stretched(effort), ...SIDES.flatMap((side) => [seen.past("headBack", `${side}Palm`, AHEAD, start, { least: 0 }), seen.past(`${side}Elbow`, "crown", UP, start, { least: -0.1 }), seen.moved(`${side}Palm`, effort, back, { most: -0.2 }, UP)])],
  }),
  tricepsStretch: (side) => ({
    tempo: [1, 1.5, 1], start: STANDS,
    effort: {
      hips: {}, arms: LOOSE, hands: { [side]: { fingers: FINGERS.flat }, [other(side)]: { fingers: FINGERS.cupped } }, feet: [onChest(`${side}LowerArm`, side, 0.16, 0.45, -0.02)],
      meets: [[`${side}Palm`, facing(shifted(onPart("a", "upperBack"), { x: 0.04 * out(side) })), tilted(35)], [`${other(side)}Palm`, facing(onPart("a", `${side}Elbow`)), tilted(60)]],
    },
    shows: ({ effort }) => [seen.apart(`${side}Palm`, "upperBack", [effort, effort.replace("effort", "held")], { most: 0.1 }), seen.apart(`${other(side)}Palm`, `${side}Elbow`, effort, { most: 0.08 }), seen.past(`${side}Elbow`, "nape", UP, effort, { least: 0.05 })],
  }),
};
