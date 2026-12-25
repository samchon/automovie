import type { AutoMovieBodySide, IAutoMovieVector3 } from "@automovie/interface";

import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import type { AutoMovieMotionExercise } from "../../../templates/activity/exercise/AutoMovieMotionExercise";
import { AXES } from "./AXES";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { exerciseCase } from "./exerciseCase";
import { limbs } from "./limbs";
import { setCase } from "./setCase";
import { weightHeld as weight } from "./weightHeld";

/** Which side works, and what the case adds to the exercise. */
interface IWork {
  readonly side: AutoMovieBodySide;

  /** Hands with a dumbbell from the first second on. */
  readonly weights?: readonly AutoMovieBodySide[];
}

/**
 * Exercises on both feet, or on one, that go from a start to an effort and back twice: with empty
 * hands, with one dumbbell and with one in each hand.
 */
export function standingSetCases(): readonly IStagedCase[] {
  return [
    ...(Object.keys(SHOWN) as readonly IStanding[]).flatMap((kind) => (ONE_SIDED.includes(kind) ? SIDES : ["right" as const]).map((side) =>
      standingSet(`exercise-row-${kind}${ONE_SIDED.includes(kind) ? `-${side}` : ""}`, kind, { side }))),
    ...(["bentOverRow", "curl", "frontRaise", "lateralRaise", "shrug", "tricepsExtension", "kettlebellSwing"] as const).map((kind, index) => {
      const side: AutoMovieBodySide = index % 2 === 0 ? "right" : "left";
      return standingSet(`exercise-load-${kind}`, kind, { side, weights: [side] });
    }),
    ...(["calfRaise", "curl", "deadlift", "lateralRaise", "overheadPress", "romanianDeadlift", "shrug"] as const).map((kind) => standingSet(`exercise-pair-${kind}`, kind, { side: "right", weights: SIDES })),
  ];
}

function standingSet(name: string, kind: IStanding, { side, weights = [] }: IWork): IStagedCase {
  const shown: IShown = SHOWN[kind];
  return exerciseCase(name, { kind, side, loads: Object.fromEntries(weights.map((hand) => [hand, hand])) }, {
    beside: () => weights.map((hand) => weight.dumbbell(hand, 6)),
    also: [...weights.map(weight.inHand), ...setCase.TWICE.flatMap((n) => shown(side)({ start: n === 1 ? "set/ready" : "set/back1", effort: `set/effort${n}`, back: `set/back${n}` }))],
  });
}

/** What is seen of a repetition in which one side works. */
type IShown = (side: AutoMovieBodySide) => (when: { readonly start: string; readonly effort: string; readonly back: string }) => setCase.ISeen;
type IStanding = keyof typeof SHOWN;

const UP: IAutoMovieVector3 = AXES.up;
const AHEAD: IAutoMovieVector3 = AXES.ahead;

/** Exercises of one side alone, or that begin with one. The others work with both. */
const ONE_SIDED: readonly string[] = ["arabesque", "closedHold", "legSwings", "lowBlock", "risingBlock", "streetRock", "thighTrap", "tricepsStretch"];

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

/** The chest is turned to a side over the hips. */
function turned(side: AutoMovieBodySide, when: string): setCase.ISeen[number] {
  return seen.turned("chest", "hips", when, side === "left" ? { least: 12, most: 24 } : { least: -24, most: -12 });
}

const SHOWN = {
  arabesque: (side) => ({ effort }) => [
    seen.past(`${side}Foot`, GROUND_TOP, UP, effort, { least: limbs.leg(0.366) }), seen.past(`${side}UpperLeg`, `${side}Heel`, AHEAD, effort, { least: limbs.leg(0.431) }), seen.bent(`${side}LowerLeg`, effort, -2, 15),
    seen.past(`${otherOf(side)}Palm`, "sternum", UP, effort, { least: limbs.arm(-0.344) }),
  ],
  armCircles: () => ({ start, effort, back }) => SIDES.flatMap((side) => [
    seen.moved(`${side}MiddleTip`, start, effort, { least: limbs.arm(1.552) }, UP), seen.moved(`${side}MiddleTip`, effort, back, { most: limbs.arm(-1.552) }, UP), seen.bent(`${side}LowerArm`, effort, -2, 60), seen.bent(`${side}LowerArm`, back, -2, 60),
  ]),
  backSquat: () => ({ start, effort }) => [...squatted(effort), ...SIDES.flatMap((side) => [seen.apart(`${side}Palm`, "nape", [start, effort], { most: limbs.arm(0.775) }), seen.past("sternum", `${side}Palm`, AHEAD, start, { least: limbs.arm(0.087) })])],
  bentOverRow: () => ({ start, effort, back }) => [
    seen.moved("neck", effort, back, { most: limbs.leg(0.053) }), ...SIDES.flatMap((side) => [seen.moved(`${side}Palm`, start, effort, { least: limbs.arm(0.345) }, UP), seen.moved(`${side}Palm`, effort, back, { most: limbs.arm(-0.345) }, UP), seen.past(`${side}Elbow`, "lowerBack", UP, effort, { least: limbs.arm(-0.086) })]),
  ],
  calfRaise: () => ({ start, effort, back }) => SIDES.flatMap((side) => [seen.moved(`${side}Heel`, start, effort, { least: limbs.leg(0.054) }, UP), seen.moved(`${side}Heel`, effort, back, { most: limbs.leg(-0.054) }, UP), seen.bent(`${side}LowerLeg`, effort, -5, 12)]),
  chestStretch: () => ({ start, effort }) => [
    ...SIDES.flatMap((side) => [seen.past("sternum", `${side}Palm`, AHEAD, effort, { least: limbs.arm(0.432) }), seen.moved(`${side}Elbow`, start, effort, { most: limbs.arm(-0.173) }, AHEAD)]), seen.apart("leftPalm", "rightPalm", effort, { least: limbs.arm(0.863) }),
  ],
  chestTrap: () => ({ start, effort }) => [seen.past("leftKnee", "sternum", AHEAD, effort, { least: limbs.leg(0.054) }), seen.moved("hips", start, effort, { most: limbs.leg(-0.022) }, UP), seen.apart("leftElbow", "rightElbow", effort, { least: limbs.arm(1.035) })],
  closedHold: (side) => ({ effort }) => [
    seen.past(`${side}Palm`, "sternum", AHEAD, effort, { least: limbs.arm(0.259) }), seen.past(`${otherOf(side)}Palm`, `${otherOf(side)}UpperArm`, AXES[otherOf(side)], effort, { least: limbs.arm(0.173) }), seen.past(`${otherOf(side)}Palm`, "sternum", UP, effort, { least: 0 }),
    ...SIDES.map((hand) => seen.moved(`${hand}Palm`, effort, effort.replace("effort", "held"), { most: limbs.arm(0.051) })),
  ],
  curl: () => ({ start, effort, back }) => SIDES.flatMap((side) => [seen.apart(`${side}Palm`, `${side}UpperArm`, effort, { most: limbs.arm(0.465) }), seen.moved(`${side}Elbow`, start, effort, { most: limbs.arm(0.137) }), seen.moved(`${side}Palm`, effort, back, { most: limbs.arm(-0.604) }, UP)]),
  deadlift: () => ({ start, effort }) => [
    seen.moved("hips", start, effort, { most: limbs.leg(-0.162) }, UP), ...SIDES.flatMap((side) => [seen.past(`${side}Knee`, `${side}Palm`, UP, effort, { least: limbs.arm(0.035) }), seen.bent(`${side}LowerArm`, effort, -2, 15), seen.past(`${side}Palm`, `${side}LowerLeg`, AHEAD, effort, { least: limbs.arm(-0.431) })]),
  ],
  frontRaise: () => (when) => SIDES.flatMap((side) => levelled(side, AHEAD, when)),
  frontSquat: () => ({ start, effort }) => [...squatted(effort), ...SIDES.flatMap((side) => [seen.apart(`${side}Palm`, `${side}UpperArm`, [start, effort], { most: limbs.arm(0.517) }), seen.past(`${side}LowerArm`, `${side}UpperArm`, AHEAD, effort, { least: limbs.arm(0.173) })])],
  gobletSquat: () => ({ start, effort }) => [...squatted(effort), seen.apart("leftPalm", "rightPalm", [start, effort], { most: limbs.arm(0.431) }), ...SIDES.map((side) => seen.apart(`${side}Palm`, "sternum", [start, effort], { most: limbs.arm(0.603) }))],
  goodMorning: () => ({ start, effort }) => [...hinged(effort), ...SIDES.map((side) => seen.apart(`${side}Palm`, "nape", [start, effort], { most: limbs.arm(0.775) }))],
  kettlebellSwing: () => ({ start, effort, back }) => [
    seen.moved("hips", start, effort, { least: limbs.leg(0.054) }, UP),
    ...SIDES.flatMap((side) => [
      seen.past(`${side}Knee`, `${side}Palm`, AHEAD, start, { least: 0 }), seen.past(`${side}Palm`, "sternum", UP, effort, { least: limbs.arm(-0.258) }), seen.bent(`${side}LowerArm`, effort, -2, 20), seen.moved(`${side}Palm`, effort, back, { most: limbs.arm(-0.69) }, UP),
    ]),
  ],
  lateralRaise: () => (when) => SIDES.flatMap((side) => levelled(side, AXES[side], when)),
  legSwings: (side) => ({ start, effort }) => [
    seen.past(`${side}UpperLeg`, `${side}Heel`, AHEAD, start, { least: limbs.leg(0.108) }), seen.past(`${side}Heel`, `${side}UpperLeg`, AHEAD, effort, { least: limbs.leg(0.431) }), seen.bent(`${side}LowerLeg`, start, -2, 20), seen.bent(`${side}LowerLeg`, effort, -2, 20),
  ],
  lowBlock: (side) => ({ start, effort }) => [
    seen.apart(`${side}Hand`, `${otherOf(side)}UpperArm`, start, { most: limbs.arm(0.603) }), seen.moved(`${side}Hand`, start, effort, { most: limbs.arm(-0.518) }, UP), seen.past(`${side}Hand`, `${side}UpperLeg`, AHEAD, effort, { least: limbs.arm(0.207) }), seen.apart(`${otherOf(side)}Hand`, `${otherOf(side)}UpperLeg`, effort, { most: limbs.arm(0.603) }),
  ],
  overheadPress: () => ({ start, effort, back }) => [...stretched(effort), ...SIDES.flatMap((side) => [seen.apart(`${side}Palm`, `${side}UpperArm`, start, { most: limbs.arm(0.517) }), seen.moved(`${side}Palm`, effort, back, { most: limbs.arm(-0.604) }, UP)])],
  risingBlock: (side) => ({ start, effort }) => [
    seen.apart(`${side}Hand`, `${side}UpperLeg`, start, { most: limbs.arm(0.603) }), seen.past(`${side}Hand`, "forehead", UP, effort, { least: 0 }), seen.past(`${side}Hand`, "forehead", AHEAD, effort, { least: limbs.arm(0.087) }),
    seen.past(`${side}Hand`, `${side}LowerArm`, UP, effort, { least: limbs.arm(0.052) }), seen.apart(`${otherOf(side)}Hand`, `${otherOf(side)}UpperLeg`, effort, { most: limbs.arm(0.603) }),
  ],
  romanianDeadlift: () => ({ effort }) => [...hinged(effort), ...SIDES.map((side) => seen.past(`${side}UpperLeg`, `${side}Palm`, UP, effort, { least: limbs.arm(0.259) }))],
  shrug: () => ({ start, effort, back }) => SIDES.flatMap((side) => [seen.moved(`${side}UpperArm`, start, effort, { least: limbs.leg(0.022) }, UP), seen.moved(`${side}UpperArm`, effort, back, { most: limbs.leg(-0.022) }, UP), seen.bent(`${side}LowerArm`, effort, -2, 15)]),
  streetRock: (side) => ({ start, effort }) => [turned(side, start), turned(otherOf(side), effort), seen.moved("hips", start, effort, { most: limbs.leg(-0.065) }, AXES[side])],
  thighTrap: (side) => ({ start, effort }) => [seen.past(`${side}LowerLeg`, `${side}UpperLeg`, UP, effort, { least: limbs.leg(-0.107), most: limbs.leg(0.107) }), seen.moved(`${side}Foot`, start, effort, { least: limbs.leg(0.323) }, UP)],
  tricepsExtension: () => ({ start, effort, back }) => [...stretched(effort), ...SIDES.flatMap((side) => [seen.past("headBack", `${side}Palm`, AHEAD, start, { least: 0 }), seen.past(`${side}Elbow`, "crown", UP, start, { least: limbs.arm(-0.172) }), seen.moved(`${side}Palm`, effort, back, { most: limbs.arm(-0.345) }, UP)])],
  tricepsStretch: (side) => ({ effort }) => [seen.apart(`${side}Palm`, "upperBack", [effort, effort.replace("effort", "held")], { most: limbs.arm(0.172) }), seen.apart(`${otherOf(side)}Palm`, `${side}Elbow`, effort, { most: limbs.arm(0.137) }), seen.past(`${side}Elbow`, "nape", UP, effort, { least: limbs.arm(0.087) })],
} as const satisfies Partial<Record<AutoMovieMotionExercise.Kind, IShown>>;
