import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameOffset, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { bounded } from "../../../internal/statement/bounded";
import { OPEN_TURNS } from "../../../internal/statement/OPEN_TURNS";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import type { IAutoMovieMotionBend } from "../../../primitives/act/IAutoMovieMotionBend";
import type { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionGrappling } from "../../../templates/interaction/grappling/AutoMovieMotionGrappling";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import type { IStagedCase } from "./IStagedCase";
import { companyCase } from "./companyCase";
import { gaitOf } from "./gaitOf";
import { goesAlong } from "./goesAlong";
import { graspOf } from "./graspOf";
import { laidOn } from "./laidOn";
import { limbs } from "./limbs";
import { promised } from "./promised";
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
    borne("social-act-hip-carry-walk", { ...onHip("left"), walks: { step: 0.36, steps: 6, seconds: 0.5 } }),
    // Across the shoulders, face down, with the head to the left of the bearer.
    borne("social-rescue-over-shoulder", {
      holds: [{ grip: laidOn(["b", "abdomen"], ["a", "yoke"], { tilt: 50 }), closes: null }, palm("right", "rightWrist"), palm("left", "leftThighFront")], at: shifted(shifted(onPart("a"), { x: -0.12, y: 0.62, z: -0.05 }, turnedBy("y", 90)), undefined, turnedBy("x", 90)),
      hold: { ...tilted(20), x: OPEN, y: OPEN, z: OPEN, turnY: bounded(20) }, bends: legs(20, 20), lift: 1.4,
    }),
    seatedOnHands(), dragged(),
  ];
}

type IGrip = AutoMovieMotionClosing.IGrip;

const SOLES: readonly string[] = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];

function palm(side: AutoMovieBodySide, site: string, person: string = "a"): IGrip {
  return { grip: laidOn([person, `${side}Palm`], ["b", site], { tilt: 60 }), closes: graspOf({ person, side, on: "b" }) };
}

/** A place before the hips of the bearer, for hips that look at the bearer. */
function before(shift: IAutoMovieFrameOffset.IShift, degrees: number = 180): IAutoMovieFrameOffset {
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
  return { holds: [palm(side, "lowerBack"), palm(other, `${side}ThighOuter`)], at: before({ x: out * 0.24, y: 0.12, z: 0.06 }, out * -90), bends: legs(50, 60) };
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
  readonly walks?: Pick<goesAlong.IWalk, "step" | "steps" | "seconds">;
}

/** `b` stands before `a`, is lifted, stays up, is set down where the way ends, and stands again. */
function borne(name: string, { holds, at: place, hold, bends, lift = 1, walks }: IBorne): IStagedCase {
  const up: number = walks === undefined ? 2 : goesAlong.lasts(walks) + 0.1;
  const way: number = walks === undefined ? 0 : (walks.steps - 1) * walks.step;
  const [reach, down] = [0.7, 0.9];
  const total: number = 0.3 + reach + 0.2 + lift + up + down;
  return companyCase(name, {
    seconds: total + 0.8, persons: [{ id: "a", moves: true }, { id: "b", person: "f-small", at: { x: 0, y: 0, z: 0.5 }, facing: 180, moves: true }],
    does: () => [
      standsUntil("b", at("holds/closed")), bears("a", STAGE_START, at("holds/closed"), ["a"], "a waits"), bears("a", at("holds/closed"), walks === undefined ? at("lands/arrival") : at("carries/arrival"), ["a", "b"], "a bears"),
      AutoMovieMotionGrappling.clinch({ id: "holds", location: here(), from: BEGIN, holds, arrives: reach, loads: 0.2, lasts: lift + up + down, stance: UNSTATED, returns: [] }),
      AutoMovieMotionReach.bring({ id: "carries", location: here(), from: at("holds/closed"), end: onPart("b"), target: place, hold: hold ?? { turnX: LEVEL, turnY: LEVEL, turnZ: LEVEL }, arrives: lift, stays: up, stance: UNSTATED }),
      AutoMovieMotionPosture.show({ id: "hangs", location: here(), from: at("holds/closed"), bends, arrives: lift, lasts: up }),
      ...(walks === undefined ? [bears("a", at("lands/arrival"), null, ["a"], "a stands")] : [goesAlong({ ...walks, id: "goes", from: at("carries/arrival"), carries: ["b"] })]),
      ...landed("b", at("carries/end"), down, way),
      promised("the other one is up", here(), at("carries/arrival"), { type: "distance", from: held(onPart("b", "leftSole"), STAGE_START), to: onPart("b", "leftSole"), along: AXES.up }, { least: limbs.metre(0.05, "b") }),
    ],
  });
}

/** Both feet of a person stay where they were at the begin between two moments, under the weight of these bodies. */
function bears(person: string, from: IAutoMovieInstantReference, lasts: IAutoMovieInstantReference | null, balanced: readonly string[], id: string): IAutoMovieStagingGroup {
  return AutoMovieMotionContact.bear({ id, location: here(), from, lasts, balanced, pose: UNSTATED, ends: footholds(person, 0) });
}

/** The soles where they stood, or some metres along +Z from there. A person who faces the other way counts them back. */
function footholds(person: string, way: number): Parameters<typeof AutoMovieMotionContact.bear>[0]["ends"] {
  const [first, ...others] = SOLES.map((part) => ({ a: facing(shifted(held(onPart(person, part), STAGE_START), { x: 0, y: 0, z: way })), b: onPart(person, part), hold: {} }));
  return [first!, ...others];
}

/** A person who was up comes down on both feet and stands to the end: the acts `lands` and `stands again`. */
function landed(person: string, from: IAutoMovieInstantReference, arrives: number, way: number): readonly IAutoMovieStagingStatement[] {
  return [
    AutoMovieMotionReach.bring({ id: "lands", location: here(), from, end: onPart(person), target: shifted(held(onPart(person), STAGE_START), { z: -way }), hold: { turnX: LEVEL, turnY: LEVEL, turnZ: LEVEL }, arrives, stance: UNSTATED }),
    AutoMovieMotionContact.bear({ id: "stands again", location: here(), from: at("lands/arrival"), lasts: null, balanced: [person], pose: UNSTATED, ends: footholds(person, -way) }),
  ];
}

/** Two who face each other lift the one between them on their near hands, and each has the other hand behind the back. */
function seatedOnHands(): IStagedCase {
  const [reach, lift, up, down] = [0.7, 1, 2, 0.9];
  const bearers = [{ id: "a", x: 0.42, facing: -90 }, { id: "c", x: -0.42, facing: 90 }] as const;
  const under = (person: string, hand: string, thigh: string): IGrip => ({ grip: laidOn([person, hand], ["b", thigh], { tilt: 75, shift: { x: 0.03 } }), closes: null });
  const seat = shifted(held(onPart("b"), STAGE_START), { y: 0.02 });
  return companyCase("social-rescue-two-person-seat", {
    seconds: 0.3 + reach + 0.2 + lift + up + down + 0.8,
    persons: [...bearers.map(({ id, x, facing: turned }) => ({ id, at: { x, y: 0, z: 0 }, facing: turned, moves: true })), { id: "b", person: "f-small", moves: true }],
    does: () => [
      standsUntil("b", at("holds/closed")), ...bearers.map(({ id }) => standsUntil(id, at("holds/closed"))),
      // Three bodies are borne by four feet from there on.
      AutoMovieMotionContact.bear({
        id: "bearers", location: here(), from: at("holds/closed"), lasts: null, balanced: ["a", "b", "c"], pose: UNSTATED, ends: [...footholds("a", 0), ...footholds("c", 0)],
      }),
      AutoMovieMotionGrappling.clinch({
        id: "holds", location: here(), from: BEGIN, arrives: reach, loads: 0.2, lasts: lift + up + down, stance: UNSTATED, returns: [],
        holds: [
          under("a", "leftPalm", "leftThighOuter"), under("c", "rightPalm", "rightThighOuter"), palm("right", "leftBack", "a"), palm("left", "rightBack", "c"),
        ],
      }),
      AutoMovieMotionReach.bring({ id: "carries", location: here(), from: at("holds/closed"), end: onPart("b"), target: seat, arrives: lift, stays: up, stance: UNSTATED }),
      AutoMovieMotionPosture.show({ id: "hangs", location: here(), from: at("holds/closed"), bends: legs(90, 90), arrives: lift, lasts: up }), ...landed("b", at("carries/end"), down, 0),
      promised("the thighs are ahead of the hips", here(), at("carries/arrival"), { type: "distance", from: onPart("b"), to: onPart("b", "leftKnee"), along: AXES.ahead }, { least: limbs.metre(0.2, "b") }),
    ],
  });
}

/** The one behind walks back and draws the other one by the ribs. The heels stay on the ground and trail. */
function dragged(): IStagedCase {
  const gait = { step: 0.25, seconds: 0.45, steps: 6, way: -1 } as const;
  const hips = onPart("b");
  return companyCase("social-rescue-drag", {
    seconds: 0.3 + 0.7 + 0.2 + gaitOf.lasts(gait) + 0.4, persons: [{ id: "a", moves: true }, { id: "b", person: "f-small", at: { x: 0, y: 0, z: 0.35 }, moves: true }],
    does: () => [
      ...["a", "b"].map((person) => standsUntil(person, at("holds/closed"))),
      AutoMovieMotionGrappling.clinch({ id: "holds", location: here(), from: BEGIN, holds: [palm("left", "leftRibs"), palm("right", "rightRibs")], arrives: 0.7, loads: 0.2, lasts: at("drags/end", 0.3), stance: UNSTATED, returns: [] }),
      AutoMovieMotionPassage.steps({ ...gaitOf(gait), id: "drags", location: here(), from: at("holds/closed") }),
      // The hips hang low before the bearer, and the trunk leans on them.
      AutoMovieMotionReach.bring({ id: "leans", location: here(), from: at("holds/closed"), end: hips, target: shifted(onPart("a"), { y: -0.35, z: 0.42 }, turnedBy("x", -35)), hold: { turnX: LEVEL, turnY: LEVEL, turnZ: LEVEL }, arrives: 0.6, stays: null, stance: UNSTATED }),
      ...SIDES.map((side) => AutoMovieMotionContact.rest({
        id: `${side} heel trails`, location: here(), from: at("holds/closed"), arrives: 0, lasts: null, a: onPart("ground", "top"), b: onPart("b", `${side}Heel`), hold: { x: OPEN, z: OPEN, ...OPEN_TURNS }, stance: UNSTATED,
      })),
      promised("the other one comes along", here(), at("drags/end"), { type: "distance", from: held(hips, STAGE_START), to: hips, along: AXES.back }, { least: 1 }),
    ],
  });
}

const LEVEL = bounded(15);
