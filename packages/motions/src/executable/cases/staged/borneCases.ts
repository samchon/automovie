import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameOffset, IAutoMovieInstantReference, IAutoMovieNumberSum, IAutoMovieStagingGroup } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { bounded } from "../../../internal/statement/bounded";
import { OPEN_TURNS } from "../../../internal/statement/OPEN_TURNS";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { sum } from "../../../internal/statement/sum";
import { walkSteps } from "../../../internal/test/walkSteps";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import type { IAutoMovieMotionBend } from "../../../primitives/act/IAutoMovieMotionBend";
import type { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionGrappling } from "../../../templates/interaction/grappling/AutoMovieMotionGrappling";
import { AutoMovieMotionWalk } from "../../../templates/locomotion/walking/AutoMovieMotionWalk";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import { bodySeen } from "./bodySeen";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { companyCase } from "./companyCase";
import { feetAfterCarry } from "./feetAfterCarry";
import { graspOf } from "./graspOf";
import { inTurn } from "./inTurn";
import { laidOn } from "./laidOn";
import { limbs } from "./limbs";
import { passengerLanding } from "./passengerLanding";
import { standsUntil } from "./standsUntil";
import { tilted } from "../../../internal/whole-body/tilted";

/**
 * One person is borne by one or two others: lifted before the chest, on a hip, over the shoulders,
 * on the hands of two, or dragged by the ribs with the heels on the ground.
 *
 * The population has no child, so its smallest grown person is lifted. All places, degrees and
 * seconds are chosen.
 */
export function borneCases(): readonly IStagedCase[] {
  return [
    borne("social-act-lift-child", { holds: [palm("left", "rightRibs"), palm("right", "leftRibs")], at: before({ y: 0.12, z: 0.27 }), bends: legs(20, 30) }),
    ...SIDES.map((side) => borne(side === "left" ? "social-act-hip-carry" : "social-act-hip-carry-right", onHip(side))),
    borne("social-act-hip-carry-walk", {
      ...onHip("left"),
      walks: [
        { side: "right", z: 0.36 }, { side: "left", z: 0.72 }, { side: "right", z: 1.08 },
        { side: "left", z: 1.44 }, { side: "right", z: 1.8 }, { side: "left", z: 1.8 },
      ],
    }),
    // Across the shoulders, face down, with the head to the left of the bearer.
    borne("social-rescue-over-shoulder", {
      holds: [{ grip: laidOn(["b", "abdomen"], ["a", "yoke"], { tilt: 50 }), closes: null }, palm("right", "rightWrist"), palm("left", "leftThighFront")], at: shifted(shifted(onPart("a"), { x: -0.12, y: 0.62, z: -0.05 }, turnedBy("y", 90)), undefined, turnedBy("x", 90)),
      hold: { ...tilted(20), x: OPEN, y: OPEN, z: OPEN, turnY: bounded(20) }, bends: legs(20, 20), lift: 1.4,
    }),
    seatedOnHands(), dragged(),
  ];
}

type IGrip = AutoMovieMotionClosing.IGrip;

function palm(side: AutoMovieBodySide, site: string, person: string = "a"): IGrip {
  return { grip: laidOn([person, `${side}Palm`], ["b", site], { tilt: 60 }), closes: graspOf({ person, side, on: "b" }) };
}

/** A place before the hips of the bearer, for hips that look at the bearer. */
function before(shift: IAutoMovieFrameOffset.IShift, degrees: number | IAutoMovieNumberSum = 180): IAutoMovieFrameOffset {
  return shifted(onPart("a"), shift, turnedBy("y", degrees));
}

/** Thighs that go up ahead, and shanks that hang from them. */
function legs(thighs: number, shanks: number): readonly [IAutoMovieMotionBend, ...IAutoMovieMotionBend[]] {
  const bend = (of: string, value: number): IAutoMovieMotionBend => ({ coordinate: { body: "b", of, axis: "flexion" }, value, spread: 10 });
  return [bend("leftUpperLeg", thighs), bend("rightUpperLeg", thighs), bend("leftLowerLeg", shanks), bend("rightLowerLeg", shanks)];
}

/** Astride one hip of the bearer, whose arm on that side goes round the back and whose other hand holds a thigh. */
function onHip(side: AutoMovieBodySide): IBorne {
  const [out, other]: readonly [number, AutoMovieBodySide] = side === "left" ? [1, "right"] : [-1, "left"];
  return { holds: [palm(side, "lowerBack"), palm(other, `${side}ThighOuter`)], at: before({ x: sum({ value: 0.24, factor: out }), y: 0.12, z: 0.06 }, sum({ value: -90, factor: out })), bends: legs(50, 60) };
}

interface IBorne {
  /** The holds. They are there before the lift. */
  readonly holds: readonly [IGrip, ...IGrip[]];

  /** Where the hips of the other one are carried, and what of it is wanted. All of it when absent. */
  readonly at: IAutoMovieFrameOffset;
  readonly hold?: IAutoMovieDirections;

  /** How the legs of the other one hang. */
  readonly bends: readonly [IAutoMovieMotionBend, ...IAutoMovieMotionBend[]];

  /** Seconds of the lift. One when absent. */
  readonly lift?: number;

  /** Steps of the bearer while the other one is up. Two seconds of standing when absent. */
  readonly walks?: readonly [IStep, ...IStep[]];
}

type IStep = Required<Pick<AutoMovieMotionWalk.IStep, "side" | "z">>;

/** `b` stands before `a`, is lifted, stays up, is set down where the way ends, and stands again. */
function borne(name: string, { holds, at: place, hold, bends, lift = 1, walks }: IBorne): IStagedCase {
  const up = walks === undefined ? 2 : at("goes/end", 0.1);
  const [reach, down] = [0.7, 0.9];
  return companyCase(name, {
    persons: [{ id: "a", moves: true }, { id: "b", person: "f-small", at: { x: 0, y: 0, z: 0.5 }, facing: 180, moves: true }],
    does: () => [
      standsUntil("b", at("holds/closed")), bears("a", STAGE_START, at("holds/closed"), ["a"], "a waits"), bears("a", at("holds/closed"), walks === undefined ? at("lands/arrival") : at("carries/arrival"), ["a", "b"], "a bears"),
      AutoMovieMotionGrappling.hold({ id: "holds", location: here(), from: BEGIN, holds, arrives: reach, loads: 0.2, lasts: at("lands/arrival"), stance: UNSTATED, returns: [] }),
      AutoMovieMotionReach.bring({ id: "carries", location: here(), from: at("holds/closed"), end: onPart("b"), target: place, hold: hold ?? { turnX: LEVEL, turnY: LEVEL, turnZ: LEVEL }, arrives: lift, stays: up, stance: UNSTATED }),
      AutoMovieMotionPosture.show({ id: "hangs", location: here(), from: at("holds/closed"), bends, arrives: at("carries/arrival"), lasts: at("carries/end") }),
      ...(walks === undefined ? [bears("a", at("lands/arrival"), null, ["a"], "a stands")] : [AutoMovieMotionWalk.walk({
        id: "goes", location: here(), from: at("carries/arrival"), stood: STAGE_START, body: "a", by: "scene", ...inTurn(walks),
        seconds: 0.5, loads: walkSteps.LOAD, shared: walkSteps.SHARED, lifts: 0.055, on: AutoMovieMotionWalk.ROLLS, arms: null, carries: ["b"],
      })]),
      ...passengerLanding("b", at("carries/end"), down, walks?.at(-1)?.z),
      bodySeen.moved(onPart("b", "leftSole"), STAGE_START.id, "carries/arrival", { least: limbs.metre(0.05, "b") }, AXES.up),
    ],
  });
}

/** Both feet of a person stay where they were at the begin between two moments, under the weight of these bodies. */
function bears(person: string, from: IAutoMovieInstantReference, lasts: IAutoMovieInstantReference | null, balanced: readonly string[], id: string): IAutoMovieStagingGroup {
  return AutoMovieMotionContact.bear({ id, location: here(), from, lasts, balanced, pose: UNSTATED, ends: feetAfterCarry(person, 0) });
}

/** Two who face each other lift the one between them on their near hands, and each has the other hand behind the back. */
function seatedOnHands(): IStagedCase {
  const [reach, lift, up, down] = [0.7, 1, 2, 0.9];
  const bearers = [{ id: "a", x: 0.42, facing: -90 }, { id: "c", x: -0.42, facing: 90 }] as const;
  const under = (person: string, hand: string, thigh: string): IGrip => ({ grip: laidOn([person, hand], ["b", thigh], { tilt: 75, shift: { x: 0.03 } }), closes: null });
  const seat = shifted(held(onPart("b"), STAGE_START), { y: 0.02 });
  return companyCase("social-rescue-two-person-seat", {
    persons: [...bearers.map(({ id, x, facing: turned }) => ({ id, at: { x, y: 0, z: 0 }, facing: turned, moves: true })), { id: "b", person: "f-small", moves: true }],
    does: () => [
      standsUntil("b", at("holds/closed")), ...bearers.map(({ id }) => standsUntil(id, at("holds/closed"))),
      // Three bodies are borne by four feet from there on.
      AutoMovieMotionContact.bear({
        id: "bearers", location: here(), from: at("holds/closed"), lasts: null, balanced: ["a", "b", "c"], pose: UNSTATED, ends: [...feetAfterCarry("a", 0), ...feetAfterCarry("c", 0)],
      }),
      AutoMovieMotionGrappling.hold({
        id: "holds", location: here(), from: BEGIN, arrives: reach, loads: 0.2, lasts: at("lands/arrival"), stance: UNSTATED, returns: [],
        holds: [
          under("a", "leftPalm", "leftThighOuter"), under("c", "rightPalm", "rightThighOuter"), palm("right", "leftBack", "a"), palm("left", "rightBack", "c"),
        ],
      }),
      AutoMovieMotionReach.bring({ id: "carries", location: here(), from: at("holds/closed"), end: onPart("b"), target: seat, arrives: lift, stays: up, stance: UNSTATED }),
      AutoMovieMotionPosture.show({ id: "hangs", location: here(), from: at("holds/closed"), bends: legs(90, 90), arrives: at("carries/arrival"), lasts: at("carries/end") }),
      ...passengerLanding("b", at("carries/end"), down),
      bodySeen.past(onPart("b", "leftKnee"), onPart("b"), AXES.ahead, "carries/arrival", { least: limbs.metre(0.2, "b") }),
    ],
  });
}

/** The one behind walks back and draws the other one by the ribs. The heels stay on the ground and trail. */
function dragged(): IStagedCase {
  const hips = onPart("b");
  return companyCase("social-rescue-drag", {
    persons: [{ id: "a", moves: true }, { id: "b", person: "f-small", at: { x: 0, y: 0, z: 0.35 }, moves: true }],
    does: () => [
      ...["a", "b"].map((person) => standsUntil(person, at("holds/closed"))),
      AutoMovieMotionGrappling.hold({ id: "holds", location: here(), from: BEGIN, holds: [palm("left", "leftRibs"), palm("right", "rightRibs")], arrives: 0.7, loads: 0.2, lasts: at("drags/end", 0.3), stance: UNSTATED, returns: [] }),
      AutoMovieMotionWalk.evenly({
        id: "drags", location: here(), from: at("holds/closed"), stood: STAGE_START, body: "a", by: "scene",
        step: -0.25, seconds: 0.45, passes: 3, first: "left", shared: 0.2, loads: walkSteps.LOAD, lowers: -0.035, on: AutoMovieMotionWalk.BACK, lifts: 0.05,
      }),
      { ...after("settled", at("drags/end"), 0.4), location: here() },
      // The hips hang low before the bearer, and the trunk leans on them.
      AutoMovieMotionReach.bring({ id: "leans", location: here(), from: at("holds/closed"), end: hips, target: shifted(onPart("a"), { y: -0.35, z: 0.42 }, turnedBy("x", -35)), hold: { turnX: LEVEL, turnY: LEVEL, turnZ: LEVEL }, arrives: 0.6, stays: null, stance: UNSTATED }),
      ...SIDES.map((side) => AutoMovieMotionContact.rest({
        id: `${side} heel trails`, location: here(), from: at("holds/closed"), arrives: 0, lasts: null, a: GROUND_TOP, b: onPart("b", `${side}Heel`), hold: { x: OPEN, z: OPEN, ...OPEN_TURNS }, stance: UNSTATED,
      })),
      bodySeen.moved(hips, STAGE_START.id, "drags/end", { least: 1 }, AXES.back),
    ],
  });
}

const LEVEL = bounded(15);
