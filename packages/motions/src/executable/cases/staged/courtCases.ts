import { attentionParts } from "../../../internal/social/attentionParts";
import { AutoMovieArchetypeBasketballHoop } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieStagingStatement } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { OPEN_TURNS } from "../../../internal/statement/OPEN_TURNS";
import { ZERO } from "../../../internal/statement/ZERO";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionStriking } from "../../../templates/activity/striking/AutoMovieMotionStriking";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { v } from "../../../internal/statement/v";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { ballAct } from "./ballAct";
import { barGrip } from "./barGrip";
import { bodySeen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { companyCase } from "./companyCase";
import { dribbles } from "./dribbles";
import { goesAlong } from "./goesAlong";
import type { handAt } from "./handAt";
import { jumpWay } from "./jumpWay";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { partModel } from "./partModel";
import { propAct } from "./propAct";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";
import { standsUntil } from "./standsUntil";

/**
 * Basketball: a dribble, shots in a jump and off one foot, a rebound, a pass from the chest, hands
 * against a shot, a body that keeps another one away, a stand of defence, hands on the ring, and a
 * defender who stays between an attacker and the basket.
 *
 * All lengths and seconds are chosen. Those of the body grow with whoever acts.
 */
export function courtCases(): readonly IStagedCase[] {
  return [
    ...SIDES.flatMap((side) => [bounced(side), jumpShot(side), layup(side)]), rebound(), chestPass(), contest(),
    // The arms stay wide of the shoulders, so that nobody comes by.
    stood("court-box-out", { hips: limbs.legs({ y: -0.237, z: -0.151 }), chest: limbs.legs({ z: 0.065 }), arms: [0, 0], hands: onSides({ at: WIDE, fingers: FINGERS.five }) }, [bodySeen.apart("leftPalm", "rightPalm", "set/kept", { least: limbs.arm(1.552) })], 0.194),
    stood("court-ready", { hips: limbs.legs({ y: -0.161, z: -0.108 }), chest: limbs.legs({ z: 0.065 }), arms: [40, 60] }, SIDES.map((side) => bodySeen.past(`${side}Palm`, "sternum", AXES.ahead, "set/kept", { least: limbs.arm(0.173) })), 0.129),
    ring("court-rim-hand", { left: 0.375, right: 0.25 }), ring("court-rim-pair", { left: 0.375, right: 0.125 }), ring("court-rim-own", { left: 0.45, right: 0.05 }), guard(),
  ];
}

function bounced(side: AutoMovieBodySide): IStagedCase {
  return companyCase(named("court-dribble", side), { seconds: dribbles.lasts(2), things: () => [ballAct.ball("basketball")], does: () => dribbles(side, 2) });
}

/** The ball leaves one hand at the top of a jump off both feet. */
function jumpShot(side: AutoMovieBodySide): IStagedCase {
  return shot("court-jump-shot", side, { jump: { flight: 0.45, ahead: 0 }, returns: 0, release: [0.1, 2.32, 0.34], rim: 4, flies: 0.85, follows: true });
}

/** The other foot steps ahead and leaves the ground, the knee goes up, and the ball is laid over the ring. */
function layup(side: AutoMovieBodySide): IStagedCase {
  return shot("court-layup", side, {
    jump: { flight: 0.5, ahead: 0.59, sinks: 0.14, low: { hips: { y: -0.13, z: -0.054 }, chest: { z: 0.071 } }, step: { free: side, z: 0.645 } },
    returns: 1.235, release: [0.12, 2.32, 1.18], rim: 2.1, flies: 0.65, follows: false,
  });
}

function shot(name: string, side: AutoMovieBodySide, { jump, returns, release: [x, y, z], rim, flies, follows }: {
  readonly jump: jumpWay.IJump;
  /** Legs ahead of the starting stance where the arms hang again. */
  readonly returns: number;

  /** Metres to the own side, up and ahead of the ball as it leaves, metres ahead to the ring, and seconds until the ball is there. */
  readonly release: readonly [number, number, number];
  readonly rim: number;
  readonly flies: number;

  /** Whether the wrist turns over after the ball. */
  readonly follows: boolean;
}): IStagedCase {
  const out: number = outOf(side);
  const other: AutoMovieBodySide = otherOf(side);
  const [palm, guides] = [`${side}Palm`, `${other}Palm`];
  return companyCase(named(name, side), {
    seconds: 3.8, persons: [{ id: "a", moves: true }], things: () => [ballAct.ball("basketball")],
    does: () => [
      jumpWay(jump),
      ...ballAct.throws({
        from: at("goes/still"), kind: "basketball", hands: [{ side, lies: v(0.1 * out, -0.6, -0.8) }], guides: [{ side: other, lies: v(-out, 0, -0.1), lets: at("goes/air", -0.04) }], release: v(x * out, y, z), back: v(0, -0.95, -0.12),
        leaves: { target: worldAt(v(0, 3.05, rim)), arrives: flies }, preparation: at("goes/low"), delivery: at("goes/air"), returns,
      }),
      ...(follows ? [bodyWish.looks("the wrist turns over", "a", palm, { at: at("throw/finish"), from: at("throw/release") }, v(0, -0.57, 0.82))] : []),
      ...SIDES.map((foot) => bodySeen.past(`${foot}ToePads`, GROUND_TOP, AXES.up, "throw/release", { least: limbs.leg(0.054) })), bodySeen.past(palm, "crown", AXES.up, "throw/release", { least: limbs.metre(0.1) }), bodySeen.past(palm, guides, AXES.up, "throw/finish", { least: 0 }),
      bodySeen.apart(BALL, guides, "throw/turn", { most: ballAct.RADIUS.basketball + 0.02 }), bodySeen.moved("hips", STAGE_START.id, "throw/release", { least: limbs.leg(0.108) }, AXES.up), ballAct.LANDS,
    ],
  });
}

/** Both hands take a ball that comes off the board at the top of a jump, and bring it under the chin. */
function rebound(): IStagedCase {
  return companyCase("court-rebound", {
    seconds: 3.2, persons: [{ id: "a", moves: true }], things: () => [ballAct.coming("basketball", v(0, 2.34, 0.34), v(0, -1.5, -1.5), 1.3)],
    does: () => [
      jumpWay({ flight: 0.5, ahead: 0 }), ...ballAct.catches({ person: "a", from: at("goes/still"), kind: "basketball", hands: ballAct.BOTH, arrives: at("goes/air"), gives: v(0, 1.4, 0.32), yields: 0.6 }),
      ...SIDES.flatMap((side) => [
        bodySeen.past(`${side}Palm`, "crown", AXES.up, "catch/contact", { least: limbs.arm(0.345) }), bodySeen.past(`${side}Palm`, "chin", AXES.up, "catch/end", { most: limbs.arm(0.034) }), bodySeen.past(`${side}ToePads`, GROUND_TOP, AXES.up, "catch/contact", { least: limbs.leg(0.054) }),
      ]),
    ],
  });
}

/** Both hands push the ball from the chest, and the arms are long as it leaves. */
function chestPass(): IStagedCase {
  return companyCase("court-chest-pass", {
    seconds: 2.4, things: () => [ballAct.ball("basketball")],
    does: () => [
      ...ballAct.throws({ kind: "basketball", hands: ballAct.PUSHES, release: v(0, 1.36, 0.5), back: v(0, -0.06, -0.27), leaves: { target: worldAt(v(0, 1.2, 3)), arrives: 0.45 }, preparation: 0.5, delivery: 0.2, finish: 0.3 }),
      ...SIDES.flatMap((side) => [bodySeen.apart(`${side}Palm`, `${side}UpperArm`, "throw/turn", { most: limbs.arm(0.724) }), bodySeen.apart(`${side}Palm`, `${side}UpperArm`, "throw/release", { least: limbs.arm(0.759) })]), ballAct.LANDS,
    ],
  });
}

/** Both hands stand high before a shooter, and the palms look at the ball. */
function contest(): IStagedCase {
  const places = SIDES.map((side) => propAct.comes(onPart("a", `${side}Palm`), bodyWish.aimed("a", v(0.2 * outOf(side), 1.93, 0.27), AXES.ahead, AXES.up), 0.4, NEARLY));
  return companyCase("court-high-hand-contest", {
    seconds: 2.4,
    does: () => [
      propAct.brings("contests", BEGIN, [places[0]!, places[1]!], 0.8), propAct.passes("the hands hang", at("contests/end"), [ballAct.hangs("a", "left", 0), { ...ballAct.hangs("a", "right", 0), arrives: 0 }]),
      ...SIDES.map((side) => bodySeen.past(`${side}Palm`, "crown", AXES.up, ["contests/brought", "contests/end"], { least: limbs.arm(0.173) })),
    ],
  });
}

/** Both feet step a little apart, the hips sink, and the body stays so. */
function stood(name: string, pose: stanceWay.IStance["pose"], also: readonly IAutoMovieStagingStatement[], wider: number): IStagedCase {
  const { positions, contacts, on, balanced } = stanceWay.into({ by: limbs.legOf("a"), left: { x: wider }, right: { x: -wider }, pose });
  return setCase(name, { positions: [...positions, { ...pose, name: "kept", arrives: 0.8 }], contacts: [...contacts, ...on(null)], balanced, also: [bodySeen.moved("hips", STAGE_START.id, "set/kept", { most: limbs.leg(-0.087) }, AXES.up), ...also] });
}

/** Two hands lie over a ring that hangs before the chest, at shares of a turn from its left side toward the person. */
function ring(name: string, turns: Readonly<Record<AutoMovieBodySide, number>>): IStagedCase {
  return companyCase(name, {
    seconds: 2,
    // The rim is 3.05 m over the origin of the hoop, and here it is as high as a chest. The board is behind it.
    things: () => [placeModel({ declaration: partModel("hoop", AutoMovieArchetypeBasketballHoop.part({ massKg: 10, basket: null })), at: v(0, 1.5 - 3.05, RIM.behind), facing: 180, fixed: true })],
    does: () => SIDES.flatMap((side) => {
      const on = shifted(shifted(onPart("hoop", "rimMouth"), undefined, turnedBy("y", -360 * turns[side])), { x: RIM.ring }, turnedBy("y", 270));
      return [
        propAct.shapes(`the ${side} fingers close`, at(STAGE_START.id, 0.8), side, FINGERS.gripped, 0.2, null),
        ...propAct.steadies(`the ${side} hand hangs on`, side, BEGIN, barGrip.join(side, { on, radius: RIM.bar }), 0.6, null), bodySeen.apart(on, `${side}Palm`, `the ${side} hand hangs on/contact`, { most: RIM.bar + 0.02 }),
      ];
    }),
  });
}

/** An attacker drives past on the left, and the defender slides along between him and the basket. */
function guard(): IStagedCase {
  const [step, seconds] = [0.39, 0.42];
  const lasts: number = goesAlong.lasts({ steps: 5, seconds });
  return companyCase("court-guard", {
    seconds: 0.6 + lasts + 0.5, persons: [{ id: "a", at: v(0, 0, 1.78), moves: true }, { id: "b", at: v(0, 0, 3), facing: 180, moves: true }],
    does: () => [
      ...["a", "b"].map((person) => standsUntil(person, at(STAGE_START.id, 0.6))), goesAlong({ person: "b", id: "drives", from: at(STAGE_START.id, 0.6), way: { x: -0.64, z: 0.77 }, step, steps: 5, seconds }),
      goesAlong({ person: "a", id: "slides", from: at(STAGE_START.id, 0.6), way: { x: 0.63, z: -0.78 }, step: 0.315, steps: 5, seconds, first: "left" }),
      AutoMovieMotionStriking.guard({
        id: "guards", location: here(), from: at(STAGE_START.id, 0.6), goes: null, arrives: lasts, lasts: null, sways: [], looks: attentionParts("a", onPart("b", "sternum")), stance: UNSTATED,
        raises: [
          // A metre of the 4.9 m to the basket.
          { end: onPart("a"), target: { type: "between", members: [{ frame: onPart("b"), weight: 0.796 }, { frame: worldAt(v(0, 0, -3)), weight: 0.204 }] }, arrives: "guard", hold: ON_THE_WAY, stance: UNSTATED },
          propAct.comes(onPart("a", "leftPalm"), bodyWish.spot("b", v(-0.45, 1.25, 0.6)), 0.5),
        ],
      }),
      bodySeen.apart(onPart("a"), onPart("b"), "guards/arrival", { least: limbs.metre(0.9), most: limbs.metre(1.1) }), bodySeen.moved(onPart("a"), STAGE_START.id, "guards/arrival", { least: limbs.leg(0.646) }, AXES.left),
    ],
  });
}

function named(kind: string, side: AutoMovieBodySide): string {
  return `${kind}${side === "left" ? "-left" : ""}`;
}

const BALL = onPart("ball", "grip");

/** The arms of who keeps somebody behind the back. */
const WIDE: handAt.IPlace = { ...limbs.reach(0.931, 0.034, 0.207), fingers: { x: 0.6, y: 0.5, z: 0.6 }, palm: { x: 0, y: -0.5, z: 0.8 } };

/** Metres from the middle of the ring to the middle line of its metal and from there to the skin, by the rules, and ahead to the plane of the board. */
const RIM = { ring: 0.234, bar: 0.009, behind: 0.93 } as const;

const NEARLY: IAutoMovieDirections = propAct.within(20);

/** Only the place on the ground counts. */
const ON_THE_WAY: IAutoMovieDirections = { x: ZERO, y: OPEN, z: ZERO, ...OPEN_TURNS };
