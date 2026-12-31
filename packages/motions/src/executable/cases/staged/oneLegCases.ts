import { AutoMovieArchetypePlyoBox } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { AXES } from "./AXES";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { benchAcross } from "./benchAcross";
import { bodySeen } from "./bodySeen";
import { exerciseCase } from "./exerciseCase";
import { legSeen } from "./legSeen";
import { limbs } from "./limbs";
import { partModel } from "./partModel";
import { promised } from "./promised";
import { setCase } from "./setCase";
import { weightHeld } from "./weightHeld";

/** Exercises in which one leg carries most of the body. */
export function oneLegCases(): readonly IStagedCase[] {
  return [
    ...SIDES.flatMap((side) => [
      reverseLunge(`reverse-lunge-${side}`, { kind: "reverseLunge", side }), lateralLunge(side), walkingLunge(`walking-lunge-${side}`, "walkingLunge", side),
      splitSquat(`bulgarian-split-squat-${side}`, side), stepUp(`step-up-${side}`, side, false), pistolSquat(side), deadlift(side),
    ]),
    reverseLunge("reverse-lunge-shallow", { kind: "shallowReverseLunge", side: "right" }), reverseLunge("reverse-lunge-alternate", { kind: "reverseLunge", side: "right", alternates: true }), stepUp("step-up-alternate", "right", true),
    // The instep finds the top of any bench.
    splitSquat("bulgarian-split-squat-low-bench", "right", 0.3), splitSquat("bulgarian-split-squat-high-bench", "right", 0.5),
    walkingLunge("walking-lunge-unbroken", "unbrokenWalkingLunge", "left"),
  ];
}

function reverseLunge(name: string, exercise: { readonly kind: "reverseLunge" | "shallowReverseLunge"; readonly side: AutoMovieBodySide; readonly alternates?: boolean }): IStagedCase {
  const deep: boolean = exercise.kind === "reverseLunge";
  return exerciseCase(`one-leg-${name}`, exercise, {
    also: setCase.TWICE.flatMap((n) => {
      const side: AutoMovieBodySide = exercise.alternates === true && n === 2 ? otherOf(exercise.side) : exercise.side;
      return deep ? [legSeen.bent(side, `set/low${n}`, 75, 105), ...lunged(side, `set/low${n}`)] : [legSeen.bent(side, `set/low${n}`, 35, 75)];
    }),
  });
}

function lateralLunge(side: AutoMovieBodySide): IStagedCase {
  return exerciseCase(`one-leg-lateral-lunge-${side}`, { kind: "lateralLunge", side }, {
    also: setCase.TWICE.flatMap((n) => [
      legSeen.bent(side, `set/low${n}`, 60, 105), legSeen.bent(otherOf(side), `set/low${n}`, -2, 25),
      bodySeen.past(`${side}Sole`, held(onPart("a"), STAGE_START), AXES[side], `set/low${n}`, { least: limbs.leg(0.538) }),
    ]),
  });
}

function walkingLunge(name: string, kind: "walkingLunge" | "unbrokenWalkingLunge", first: AutoMovieBodySide): IStagedCase {
  return exerciseCase(`one-leg-${name}`, { kind, side: first }, {
    also: setCase.TWICE.flatMap((n) => {
      const lead: AutoMovieBodySide = n === 1 ? first : otherOf(first);
      return [legSeen.bent(lead, `set/low${n}`, 75, 105), ...lunged(lead, `set/low${n}`)];
    }),
  });
}

function splitSquat(name: string, side: AutoMovieBodySide, height?: number): IStagedCase {
  const [rear, { beside, on }]: readonly [AutoMovieBodySide, ReturnType<typeof benchAcross>] = [otherOf(side), benchAcross(-0.85, height)];
  return exerciseCase(`one-leg-${name}`, { kind: "bulgarianSplitSquat", side, on }, {
    beside,
    also: setCase.TWICE.flatMap((n) => [legSeen.bent(side, `set/low${n}`, 75, 105), legSeen.levelThigh(side, `set/low${n}`, 20), bodySeen.past(`${rear}Sole`, `${rear}FootTop`, AXES.up, `set/low${n}`, { least: limbs.leg(0.022) })]),
  });
}

function stepUp(name: string, side: AutoMovieBodySide, alternates: boolean): IStagedCase {
  return exerciseCase(`one-leg-${name}`, { kind: "stepUp", side, alternates, on: { site: onPart("box", "top") } }, {
    beside: () => [placeModel({ declaration: partModel("box", AutoMovieArchetypePlyoBox.part({ height: BOX, width: 0.7, depth: 0.5, massKg: 19 })), at: { x: 0, y: 0, z: 0.5 }, fixed: true })],
    also: setCase.TWICE.flatMap((n) => {
      const lead: AutoMovieBodySide = alternates && n === 2 ? otherOf(side) : side;
      return [
        legSeen.bent(lead, `set/on${n}`, 50, 110), legSeen.bent(lead, `set/high${n}`, -2, 25),
        // The other leg gives no push on the way.
        bodySeen.past(`${otherOf(lead)}ToePads`, onPart("box", "top"), AXES.up, `set/follows${n}`, { least: 0.02 }),
      ];
    }),
  });
}

function pistolSquat(side: AutoMovieBodySide): IStagedCase {
  return exerciseCase(`one-leg-pistol-squat-${side}`, { kind: "pistolSquat", side }, {
    also: setCase.TWICE.flatMap((n) => [
      legSeen.bent(side, `set/low${n}`, 100, 130), legSeen.bent(otherOf(side), `set/low${n}`, -2, 35),
      // At least as low as a level thigh.
      promised(`the hips are as low as the knee at ${n}`, here(), at(`set/low${n}`), { type: "angle", a: { type: "world" }, axisA: AXES.up, b: { type: "aimed", from: onPart("a", `${side}UpperLeg`), axis: AXES.ahead, toward: onPart("a", `${side}LowerLeg`) }, axisB: AXES.ahead }, { most: 100 }),
    ]),
  });
}

/** A dumbbell hangs from each hand. */
function deadlift(side: AutoMovieBodySide): IStagedCase {
  const other: AutoMovieBodySide = otherOf(side);
  return exerciseCase(`one-leg-single-leg-deadlift-${side}`, { kind: "singleLegDeadlift", side, loads: { left: "left", right: "right" } }, {
    beside: () => SIDES.map((hand) => weightHeld.dumbbell(hand, 8)),
    also: [
      ...SIDES.map((hand) => weightHeld.inHand(hand)),
      ...setCase.TWICE.flatMap((n) => [
        legSeen.bent(side, `set/low${n}`, 0, 30),
        promised(`the free leg is level at ${n}`, here(), at(`set/low${n}`), { type: "angle", a: { type: "world" }, axisA: AXES.up, b: { type: "aimed", from: onPart("a", `${other}UpperLeg`), axis: AXES.ahead, toward: onPart("a", `${other}Foot`) }, axisB: AXES.ahead }, { least: 75, most: 105 }),
        ...SIDES.map((hand) => bodySeen.moved(`${hand}Palm`, STAGE_START.id, `set/low${n}`, { least: limbs.arm(0.432) })),
      ]),
    ],
  });
}

/** The front thigh is level, and the rear knee is close to the ground without touching it. */
function lunged(front: AutoMovieBodySide, moment: string): readonly IAutoMovieStagingStatement[] {
  return [legSeen.levelThigh(front, moment, 20), bodySeen.past(`${otherOf(front)}LowerLeg`, GROUND_TOP, AXES.up, moment, { least: limbs.leg(0.054), most: limbs.leg(0.268) })];
}

/** Metres from the ground to the top of the box. */
const BOX: number = 0.35;
