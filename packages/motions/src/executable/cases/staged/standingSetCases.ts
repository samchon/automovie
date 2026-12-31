import type { AutoMovieBodySide, IAutoMovieVector3 } from "@automovie/interface";

import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import type { AutoMovieMotionExercise } from "../../../templates/activity/exercise/AutoMovieMotionExercise";
import { AXES } from "./AXES";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen } from "./bodySeen";
import { exerciseCase } from "./exerciseCase";
import { limbs } from "./limbs";
import { setCase } from "./setCase";
import { weightHeld } from "./weightHeld";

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
    beside: () => weights.map((hand) => weightHeld.dumbbell(hand, 6)),
    also: [...weights.map(weightHeld.inHand), ...setCase.TWICE.flatMap((n) => shown(side)({ start: n === 1 ? "set/ready" : "set/back1", effort: `set/effort${n}`, back: `set/back${n}` }))],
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
    bodySeen.past(`${side}Hand`, `${side}UpperArm`, UP, effort, { least: limbs.arm(-0.206), most: limbs.arm(0.206) }), bodySeen.past(`${side}Palm`, `${side}UpperArm`, along, effort, { least: limbs.arm(0.69) }), bodySeen.bent(`${side}LowerArm`, effort, -2, 20),
    bodySeen.moved(`${side}Palm`, start, effort, { least: limbs.arm(0.69) }, UP), bodySeen.moved(`${side}Palm`, effort, back, { most: limbs.arm(-0.69) }, UP),
  ];
}

function squatted(when: string): setCase.ISeen {
  return SIDES.map((side) => bodySeen.past(`${side}UpperLeg`, `${side}LowerLeg`, UP, when, { least: limbs.leg(-0.129), most: limbs.leg(0.107) }));
}

function hinged(when: string, bends: readonly [number, number] = [5, 35]): setCase.ISeen {
  return [bodySeen.past("neck", "hips", AHEAD, when, { least: limbs.leg(0.323) }), ...SIDES.map((side) => bodySeen.bent(`${side}LowerLeg`, when, ...bends))];
}

/** A straight arm over the head. */
function stretched(when: string): setCase.ISeen {
  return SIDES.flatMap((side) => [bodySeen.past(`${side}Palm`, "crown", UP, when, { least: limbs.arm(0.173) }), bodySeen.bent(`${side}LowerArm`, when, -2, 20)]);
}

/** The chest is turned to a side over the hips. */
function turned(side: AutoMovieBodySide, when: string): setCase.ISeen[number] {
  return bodySeen.turned("chest", "hips", when, side === "left" ? { least: 12, most: 24 } : { least: -24, most: -12 });
}

const SHOWN = {
  arabesque: (side) => ({ effort }) => [
    bodySeen.past(`${side}Foot`, GROUND_TOP, UP, effort, { least: limbs.leg(0.366) }), bodySeen.past(`${side}UpperLeg`, `${side}Heel`, AHEAD, effort, { least: limbs.leg(0.431) }), bodySeen.bent(`${side}LowerLeg`, effort, -2, 15),
    bodySeen.past(`${otherOf(side)}Palm`, "sternum", UP, effort, { least: limbs.arm(-0.344) }),
  ],
  armCircles: () => ({ start, effort, back }) => SIDES.flatMap((side) => [
    bodySeen.moved(`${side}MiddleTip`, start, effort, { least: limbs.arm(1.552) }, UP), bodySeen.moved(`${side}MiddleTip`, effort, back, { most: limbs.arm(-1.552) }, UP), bodySeen.bent(`${side}LowerArm`, effort, -2, 60), bodySeen.bent(`${side}LowerArm`, back, -2, 60),
  ]),
  backSquat: () => ({ start, effort }) => [...squatted(effort), ...SIDES.flatMap((side) => [bodySeen.apart(`${side}Palm`, "nape", [start, effort], { most: limbs.arm(0.775) }), bodySeen.past("sternum", `${side}Palm`, AHEAD, start, { least: limbs.arm(0.087) })])],
  bentOverRow: () => ({ start, effort, back }) => [
    bodySeen.moved("neck", effort, back, { most: limbs.leg(0.053) }), ...SIDES.flatMap((side) => [bodySeen.moved(`${side}Palm`, start, effort, { least: limbs.arm(0.345) }, UP), bodySeen.moved(`${side}Palm`, effort, back, { most: limbs.arm(-0.345) }, UP), bodySeen.past(`${side}Elbow`, "lowerBack", UP, effort, { least: limbs.arm(-0.086) })]),
  ],
  calfRaise: () => ({ start, effort, back }) => SIDES.flatMap((side) => [bodySeen.moved(`${side}Heel`, start, effort, { least: limbs.leg(0.054) }, UP), bodySeen.moved(`${side}Heel`, effort, back, { most: limbs.leg(-0.054) }, UP), bodySeen.bent(`${side}LowerLeg`, effort, -5, 12)]),
  chestStretch: () => ({ start, effort }) => [
    ...SIDES.flatMap((side) => [bodySeen.past("sternum", `${side}Palm`, AHEAD, effort, { least: limbs.arm(0.432) }), bodySeen.moved(`${side}Elbow`, start, effort, { most: limbs.arm(-0.173) }, AHEAD)]), bodySeen.apart("leftPalm", "rightPalm", effort, { least: limbs.arm(0.863) }),
  ],
  chestTrap: () => ({ start, effort }) => [bodySeen.past("leftKnee", "sternum", AHEAD, effort, { least: limbs.leg(0.054) }), bodySeen.moved("hips", start, effort, { most: limbs.leg(-0.022) }, UP), bodySeen.apart("leftElbow", "rightElbow", effort, { least: limbs.arm(1.035) })],
  closedHold: (side) => ({ effort }) => [
    bodySeen.past(`${side}Palm`, "sternum", AHEAD, effort, { least: limbs.arm(0.259) }), bodySeen.past(`${otherOf(side)}Palm`, `${otherOf(side)}UpperArm`, AXES[otherOf(side)], effort, { least: limbs.arm(0.173) }), bodySeen.past(`${otherOf(side)}Palm`, "sternum", UP, effort, { least: 0 }),
    ...SIDES.map((hand) => bodySeen.moved(`${hand}Palm`, effort, effort.replace("effort", "held"), { most: limbs.arm(0.051) })),
  ],
  curl: () => ({ start, effort, back }) => SIDES.flatMap((side) => [bodySeen.apart(`${side}Palm`, `${side}UpperArm`, effort, { most: limbs.arm(0.465) }), bodySeen.moved(`${side}Elbow`, start, effort, { most: limbs.arm(0.137) }), bodySeen.moved(`${side}Palm`, effort, back, { most: limbs.arm(-0.604) }, UP)]),
  deadlift: () => ({ start, effort }) => [
    bodySeen.moved("hips", start, effort, { most: limbs.leg(-0.162) }, UP), ...SIDES.flatMap((side) => [bodySeen.past(`${side}Knee`, `${side}Palm`, UP, effort, { least: limbs.arm(0.035) }), bodySeen.bent(`${side}LowerArm`, effort, -2, 15), bodySeen.past(`${side}Palm`, `${side}LowerLeg`, AHEAD, effort, { least: limbs.arm(-0.431) })]),
  ],
  frontRaise: () => (when) => SIDES.flatMap((side) => levelled(side, AHEAD, when)),
  frontSquat: () => ({ start, effort }) => [...squatted(effort), ...SIDES.flatMap((side) => [bodySeen.apart(`${side}Palm`, `${side}UpperArm`, [start, effort], { most: limbs.arm(0.517) }), bodySeen.past(`${side}LowerArm`, `${side}UpperArm`, AHEAD, effort, { least: limbs.arm(0.173) })])],
  gobletSquat: () => ({ start, effort }) => [...squatted(effort), bodySeen.apart("leftPalm", "rightPalm", [start, effort], { most: limbs.arm(0.431) }), ...SIDES.map((side) => bodySeen.apart(`${side}Palm`, "sternum", [start, effort], { most: limbs.arm(0.603) }))],
  goodMorning: () => ({ start, effort }) => [...hinged(effort), ...SIDES.map((side) => bodySeen.apart(`${side}Palm`, "nape", [start, effort], { most: limbs.arm(0.775) }))],
  kettlebellSwing: () => ({ start, effort, back }) => [
    bodySeen.moved("hips", start, effort, { least: limbs.leg(0.054) }, UP),
    ...SIDES.flatMap((side) => [
      bodySeen.past(`${side}Knee`, `${side}Palm`, AHEAD, start, { least: 0 }), bodySeen.past(`${side}Palm`, "sternum", UP, effort, { least: limbs.arm(-0.258) }), bodySeen.bent(`${side}LowerArm`, effort, -2, 20), bodySeen.moved(`${side}Palm`, effort, back, { most: limbs.arm(-0.69) }, UP),
    ]),
  ],
  lateralRaise: () => (when) => SIDES.flatMap((side) => levelled(side, AXES[side], when)),
  legSwings: (side) => ({ start, effort }) => [
    bodySeen.past(`${side}UpperLeg`, `${side}Heel`, AHEAD, start, { least: limbs.leg(0.108) }), bodySeen.past(`${side}Heel`, `${side}UpperLeg`, AHEAD, effort, { least: limbs.leg(0.431) }), bodySeen.bent(`${side}LowerLeg`, start, -2, 20), bodySeen.bent(`${side}LowerLeg`, effort, -2, 20),
  ],
  lowBlock: (side) => ({ start, effort }) => [
    bodySeen.apart(`${side}Hand`, `${otherOf(side)}UpperArm`, start, { most: limbs.arm(0.603) }), bodySeen.moved(`${side}Hand`, start, effort, { most: limbs.arm(-0.518) }, UP), bodySeen.past(`${side}Hand`, `${side}UpperLeg`, AHEAD, effort, { least: limbs.arm(0.207) }), bodySeen.apart(`${otherOf(side)}Hand`, `${otherOf(side)}UpperLeg`, effort, { most: limbs.arm(0.603) }),
  ],
  overheadPress: () => ({ start, effort, back }) => [...stretched(effort), ...SIDES.flatMap((side) => [bodySeen.apart(`${side}Palm`, `${side}UpperArm`, start, { most: limbs.arm(0.517) }), bodySeen.moved(`${side}Palm`, effort, back, { most: limbs.arm(-0.604) }, UP)])],
  risingBlock: (side) => ({ start, effort }) => [
    bodySeen.apart(`${side}Hand`, `${side}UpperLeg`, start, { most: limbs.arm(0.603) }), bodySeen.past(`${side}Hand`, "forehead", UP, effort, { least: 0 }), bodySeen.past(`${side}Hand`, "forehead", AHEAD, effort, { least: limbs.arm(0.087) }),
    bodySeen.past(`${side}Hand`, `${side}LowerArm`, UP, effort, { least: limbs.arm(0.052) }), bodySeen.apart(`${otherOf(side)}Hand`, `${otherOf(side)}UpperLeg`, effort, { most: limbs.arm(0.603) }),
  ],
  romanianDeadlift: () => ({ effort }) => [...hinged(effort), ...SIDES.map((side) => bodySeen.past(`${side}UpperLeg`, `${side}Palm`, UP, effort, { least: limbs.arm(0.259) }))],
  shrug: () => ({ start, effort, back }) => SIDES.flatMap((side) => [bodySeen.moved(`${side}UpperArm`, start, effort, { least: limbs.leg(0.022) }, UP), bodySeen.moved(`${side}UpperArm`, effort, back, { most: limbs.leg(-0.022) }, UP), bodySeen.bent(`${side}LowerArm`, effort, -2, 15)]),
  streetRock: (side) => ({ start, effort }) => [turned(side, start), turned(otherOf(side), effort), bodySeen.moved("hips", start, effort, { most: limbs.leg(-0.065) }, AXES[side])],
  thighTrap: (side) => ({ start, effort }) => [bodySeen.past(`${side}LowerLeg`, `${side}UpperLeg`, UP, effort, { least: limbs.leg(-0.107), most: limbs.leg(0.107) }), bodySeen.moved(`${side}Foot`, start, effort, { least: limbs.leg(0.323) }, UP)],
  tricepsExtension: () => ({ start, effort, back }) => [...stretched(effort), ...SIDES.flatMap((side) => [bodySeen.past("headBack", `${side}Palm`, AHEAD, start, { least: 0 }), bodySeen.past(`${side}Elbow`, "crown", UP, start, { least: limbs.arm(-0.172) }), bodySeen.moved(`${side}Palm`, effort, back, { most: limbs.arm(-0.345) }, UP)])],
  tricepsStretch: (side) => ({ effort }) => [bodySeen.apart(`${side}Palm`, "upperBack", [effort, effort.replace("effort", "held")], { most: limbs.arm(0.172) }), bodySeen.apart(`${otherOf(side)}Palm`, `${side}Elbow`, effort, { most: limbs.arm(0.137) }), bodySeen.past(`${side}Elbow`, "nape", UP, effort, { least: limbs.arm(0.087) })],
} as const satisfies Partial<Record<AutoMovieMotionExercise.Kind, IShown>>;
