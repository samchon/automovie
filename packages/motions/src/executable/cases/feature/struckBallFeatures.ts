import { AutoMovieArchetypeBaseballBat, AutoMovieArchetypeRacket } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSport } from "../../../templates/activity/sport/AutoMovieMotionHumanSport";
import { ballStrikeCaseBall } from "../internal/ballStrikeCaseBall";
import { socialActCase } from "../internal/socialActCase";
import { requireValue } from "../requireValue";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * A ball the body meets: headed, returned with a racket, kicked, and taken down
 * on the chest and on the thigh. The ball hangs or lies where the performer's
 * own body reaches it, holds still until it is met, is touched by the part the
 * act names, and then goes the way the act sent it.
 */
export function struckBallFeatures(): readonly IMotionFeatureCase[] {
  return [header(), forehand(), kick(), chestTrap(), thighTrap(), baseballHit()];
}

/** A football before the brow is headed eight metres a second straight ahead. */
function header(): IMotionFeatureCase {
  const ball = resting("football");
  const speed = 8;
  return {
    name: "sport-header",
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    fitted: (body) => ball.at({ x: 0, y: body.headHeight, z: 2.5 * body.headRadius }),
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "header", location: here(),
      ...AutoMovieMotionHumanSport.header({ ball: "ball", impact: 0.4, recovery: 0.5, speed }),
    }),
    get promises(): IMotionFeatureCase["promises"] {
      return [
        { type: "order", instants: ["ready", "stroke", "relax"].map((event) => at("header", event)) },
        still(at("header", "stroke")),
        touched({ type: "region", region: "forehead" }, ball.radius(), at("header", "stroke")),
        sent("header", speed),
        { type: "end", base: "standing" },
      ];
    },
  };
}

/** A tennis ball beside the racket arm is returned straight ahead by the strings. */
function forehand(): IMotionFeatureCase {
  const ball = resting("tennis");
  const speed = 8.9;
  const face: IMotionFeaturePoint = { type: "site", prop: "racket", site: "face" };
  const grip: IMotionFeaturePoint = { type: "site", prop: "racket", site: "grip" };
  const stroke = at("forehand", "stroke");
  const met: IMotionFeatureCase.IAt = { type: "at", instants: [stroke] };
  const racket = socialActCase.inHand("racket", AutoMovieArchetypeRacket.create({
    location: here(), id: "racket", kind: "tennis",
    thickness: 0.024, handleLength: 0.185, neckRadius: 0.009, rimWidth: 0.011,
  }, 1), "right", "grip");
  return {
    name: "sport-forehand",
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    fitted(body) {
      const arm = body.upperArm + body.forearm;
      const { props, solids } = ball.at({ x: -body.shoulderHalfWidth - arm, y: body.chestHeight, z: arm });
      return { props: [...props, racket], solids };
    },
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "forehand", location: here(),
      ...AutoMovieMotionHumanSport.forehand({
        tool: "racket", hand: "right", ball: "ball", impact: 0.55, recovery: 0.4,
        contactSpeed: 10, follow: 0.25, speed,
      }),
    }),
    get promises(): IMotionFeatureCase["promises"] {
      return [
        { type: "order", instants: ["ready", "strokeStart", "stroke", "strokeEnd", "relax"].map((event) => at("forehand", event)) },
        still(stroke),
        touched(face, ball.radius(), stroke),
        // The strings look the way the ball goes, and the head of the racket lies out from the hand.
        { type: "faces", point: face, toward: AHEAD, maximum: 45, during: met },
        { type: "past", point: face, of: grip, along: { x: -1, y: 0, z: 0 }, minimum: 0, during: met },
        fastest(face, "forehand"),
        sent("forehand", speed),
        { type: "end", base: "standing" },
      ];
    },
  };
}

/** A baseball at the waist before a right-handed batter is driven out to the pitcher at the left. */
function baseballHit(): IMotionFeatureCase {
  const ball = resting("baseball");
  const pace = 14;
  const sweet: IMotionFeaturePoint = { type: "site", prop: "bat", site: "strike" };
  const impact = at("implementHit", "impact");
  const bat = socialActCase.inHand("bat", AutoMovieArchetypeBaseballBat.create({
    location: here(), id: "bat", model: "s154", diameter: 0.064, handleDiameter: 0.025,
  }, 1), "right", "primaryGrip");
  return {
    name: "sport-baseball-hit",
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    fitted(body) {
      // Half the arm to the hands and the length of the bat from them to its sweet spot.
      const { props, solids } = ball.at({ x: 0, y: body.waistHeight, z: 0.5 * (body.upperArm + body.forearm) + 0.6 });
      return { props: [...props, bat], solids };
    },
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "implementHit", location: here(),
      ...AutoMovieMotionHumanSport.implementHit({
        kind: "baseballHit", tool: "bat", ball: "ball", hand: "right",
        support: { site: "supportGrip", freedom: { type: "cylinder", axis: { x: 1, y: 0, z: 0 } } },
        // The barrel points away from the batter and its face at the pitcher.
        target: {
          type: "proportional", of: { type: "centre", entity: "ball" }, axes: "world", x: { radii: { ball: -1 } },
          facing: { y: { x: 1, y: 0, z: 0 }, z: { x: 0, y: 0, z: -1 } },
        },
        // It waits above and behind the right shoulder.
        windup: {
          target: {
            type: "proportional", of: { type: "link", link: "rightUpperArm" }, axes: "heading",
            x: { shares: { forearm: -0.6 } }, y: { shares: { forearm: 1.8 } }, z: { shares: { forearm: 0.4 } },
          },
        },
        turn: { backswing: -40, finish: 50, finishAfter: 0.3 },
        ready: 0.6, swing: 0.24, followSeconds: 0.1, recovery: 0.6, speed: 15, follow: 0.3,
        velocity: { x: pace, y: 0, z: 0 },
      }),
    }),
    get promises(): IMotionFeatureCase["promises"] {
      return [
        { type: "order", instants: ["ready", "impact", "through", "finish"].map((event) => at("implementHit", event)) },
        still(impact),
        touched(sweet, ball.radius(), impact),
        {
          type: "past", point: sweet, of: { type: "joint", bone: "rightUpperArm" }, along: { x: 0, y: 1, z: 0 }, minimum: 0,
          during: { type: "at", instants: [at("implementHit", "ready")] },
        },
        {
          // Both hands swing it.
          type: "meet", a: { type: "socket", socket: "gripLeft" }, b: { type: "site", prop: "bat", site: "supportGrip" },
          during: { type: "at", instants: [impact] },
        },
        {
          type: "travel", point: BALL, from: impact, to: { type: "after", of: impact, seconds: SEEN },
          along: { x: 1, y: 0, z: 0 }, minimum: pace * SEEN - AIM, maximum: pace * SEEN + AIM,
        },
        { type: "end", base: "standing" },
      ];
    },
  };
}

/** A football lying a foot's length before the right foot is kicked off the instep. */
function kick(): IMotionFeatureCase {
  const ball = resting("football");
  const speed = 5;
  const stroke = at("kickBall", "stroke");
  const toes: AutoMovieHumanoidBone = "rightToes";
  return {
    name: "sport-kick-ball",
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    fitted: (body) => ball.at({ x: -body.hipHalfWidth, y: ball.radius(), z: body.footLength + ball.radius() }),
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "kickBall", location: here(),
      ...AutoMovieMotionHumanSport.kickBall({
        ball: "ball", foot: "right", backswing: 0.35, followThrough: 0.2, recovery: 0.4,
        contactSpeed: 8, follow: 0.2, speed,
        // From rest to eight metres a second over a leg's length.
        swing: { ...AutoMovieMotionHumanSport.INSTEP_KICK, seconds: 0.25 },
      }),
    }),
    get promises(): IMotionFeatureCase["promises"] {
      return [
        { type: "order", instants: ["ready", "strokeStart", "stroke", "strokeEnd", "relax"].map((event) => at("kickBall", event)) },
        still(stroke),
        // The joint of the toes is the middle of the instep.
        touched({ type: "joint", bone: toes }, ball.radius(), stroke),
        { type: "height", bones: ["rightFoot", toes], minimum: -0.01, during: FILM },
        {
          // The leg is drawn back before it swings.
          type: "past", point: { type: "joint", bone: toes }, of: { type: "joint", bone: "rightUpperLeg" }, along: AHEAD,
          per: { measures: ["shank"] }, maximum: -1, during: { type: "at", instants: [at("kickBall", "strokeStart")] },
        },
        ...planted(["soleLeft"]),
        fastest({ type: "joint", bone: toes }, "kickBall"),
        {
          // The grass may slow it, never turn it or push it.
          type: "travel", point: BALL, from: stroke, to: { type: "after", of: stroke, seconds: SEEN },
          along: AHEAD, minimum: 0.8 * speed * SEEN, maximum: speed * SEEN + AIM,
        },
        { type: "end", base: "standing" },
      ];
    },
  };
}

/**
 * A football at the chest drops off it: it stays where it hangs until the chest
 * meets it, and both feet stay planted.
 */
function chestTrap(): IMotionFeatureCase {
  const ball = resting("football");
  const trap = at("chestTrap", "trap");
  return {
    name: "sport-chest-trap",
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    fitted: (body) => ({
      ...ball.at(before(body, ball.radius())),
      composition: AutoMovieMotionHumanChain.subject("a").play(takeDown(body, 0.4)),
    }),
    get promises(): IMotionFeatureCase["promises"] {
      return [
        { type: "order", instants: ["prepare", "trap", "relax"].map((event) => at("chestTrap", event)) },
        still(trap),
        touched({ type: "region", region: "sternum" }, ball.radius(), trap),
        {
          type: "travel", point: BALL, from: trap, to: { type: "film", bound: "end" }, measure: "height",
          maximum: -AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
        {
          // It drops by the feet instead of springing away.
          type: "travel", point: BALL, from: trap, to: { type: "after", of: trap, seconds: SEEN }, measure: "floor",
          maximum: 0.05,
        },
        ...planted(["soleLeft", "soleRight"]),
      ];
    },
  };
}

/**
 * The football drops off the chest onto the raised right thigh, which takes its
 * speed, and the foot steps back down.
 */
function thighTrap(): IMotionFeatureCase {
  const ball = resting("football");
  const chest = at("chestTrap", "trap");
  const thigh = at("thighTrap", "trap");
  const recovery = 0.035;
  const share = 0.55;
  return {
    name: "sport-thigh-trap",
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    fitted(body) {
      // The thigh stands ready when the ball has fallen from the chest to it.
      const tilt = (THIGH * Math.PI) / 180;
      const rest = body.hipHeight - share * body.thigh * Math.cos(tilt) + (body.thighRadius + ball.radius()) * Math.sin(tilt);
      const falls = Math.sqrt((2 * (body.chestHeight - rest)) / GRAVITY) - recovery;
      return {
        ...ball.at(before(body, ball.radius())),
        composition: AutoMovieMotionHumanChain.subject("a").play(takeDown(body, recovery)).play({
          id: "thighTrap", location: here(),
          ...AutoMovieMotionHumanSport.thighTrap({
            ball: "ball", side: "right", share,
            gather: { seconds: 0.3 * falls, posture: UPRIGHT },
            lift: { seconds: 0.5 * falls, posture: RAISED },
            receive: { seconds: 0.2 * falls, posture: RAISED },
            lower: { seconds: 0.24, posture: UPRIGHT },
            settle: { seconds: 0.24, posture: UPRIGHT },
          }),
        }),
      };
    },
    promises: [
      { type: "order", instants: [chest, thigh] },
      { type: "height", bones: ["rightFoot", "rightToes"], minimum: 0, during: { type: "at", instants: [thigh] } },
      {
        type: "travel", point: BALL, from: chest, to: thigh, measure: "height",
        per: { measures: ["thigh"] }, maximum: -0.5,
      },
      {
        // The thigh takes its speed. Unhindered it would fall some 12 cm more.
        type: "travel", point: BALL, from: thigh, to: { type: "after", of: thigh, seconds: 0.05 }, measure: "height",
        minimum: -0.03,
      },
      ...planted(["soleLeft"]),
      { type: "end", base: "standing" },
    ],
  };
}

/** The chest brought to the ball that hangs before it. */
function takeDown(body: IAutoMovieBodyMeasure, recovery: number): Parameters<ReturnType<typeof AutoMovieMotionHumanChain.subject>["play"]>[0] {
  return {
    id: "chestTrap", location: here(),
    ...AutoMovieMotionHumanSport.chestTrap({ ball: "ball", point: before(body, 0), impact: 0.28, recovery }),
  };
}

/** A place at the height of the chest, a little before it and `off` further ahead. */
function before(body: IAutoMovieBodyMeasure, off: number): IAutoMovieVector3 {
  return { x: 0, y: body.chestHeight, z: 0.65 * body.chestDepth + off };
}

/** One ball of its kind, made when it is first read, which can hang anywhere. */
function resting(kind: "baseball" | "football" | "tennis") {
  const made = (centre: IAutoMovieVector3): ballStrikeCaseBall.IProp => requireValue(ballStrikeCaseBall(
    () => centre, kind, { location: here(), grip: kind === "football" ? "two-hand" : "power", seed: 1 },
  ));
  let radius: number | undefined;
  return {
    radius(): number {
      if (radius === undefined) radius = made({ x: 0, y: 0, z: 0 }).radius;
      return radius;
    },
    at(centre: IAutoMovieVector3) {
      const { prop, shapes } = made(centre);
      return { props: [prop], solids: { ball: shapes } };
    },
  };
}

/** The ball does not move before it is met. */
function still(met: IMotionFeatureCase.Instant): IMotionFeaturePromise {
  return {
    type: "travel", point: BALL, from: { type: "film", bound: "start" }, to: met, measure: "distance",
    maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
  };
}

/** The part's place lies on the ball's surface as it is met, within a centimetre and a half. */
function touched(part: IMotionFeaturePoint, radius: number, met: IMotionFeatureCase.Instant): IMotionFeaturePromise {
  return {
    type: "apart", a: part, b: BALL, minimum: radius - 0.015, maximum: radius + 0.015,
    during: { type: "at", instants: [met] },
  };
}

/** A tenth of a second later the ball is as far ahead as its stated speed takes it. */
function sent(action: string, speed: number): IMotionFeaturePromise {
  const stroke = at(action, "stroke");
  return {
    type: "travel", point: BALL, from: stroke, to: { type: "after", of: stroke, seconds: SEEN },
    along: AHEAD, minimum: speed * SEEN - AIM, maximum: speed * SEEN + AIM,
  };
}

/** What strikes is nowhere faster than between the end of its way back and the end of its way through. */
function fastest(point: IMotionFeaturePoint, action: string): IMotionFeaturePromise {
  return { type: "fastest", point, during: { type: "between", from: at(action, "strokeStart"), to: at(action, "strokeEnd") } };
}

function planted(soles: readonly ("soleLeft" | "soleRight")[]): readonly IMotionFeaturePromise[] {
  return soles.map((socket) => ({
    type: "travel", point: { type: "socket", socket }, from: { type: "film", bound: "start" }, to: { type: "film", bound: "end" },
    measure: "floor", maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SLIP,
  }));
}

function at(action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", action, event };
}

const BALL: IMotionFeaturePoint = { type: "site", prop: "ball", site: "grip" };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const FILM: IMotionFeatureCase.IBetween = {
  type: "between", from: { type: "film", bound: "start" }, to: { type: "film", bound: "end" },
};

/** Seconds after the contact at which the ball's way is read, and the metres it may be off. */
const SEEN = 0.1;
const AIM = 0.01;

/** Metres per second squared. */
const GRAVITY = 9.81;

/** Degrees the hip bends to hold the thigh under the ball: a choice of the case. */
const THIGH = 48;

const UPRIGHT: IAutoMovieMotionHumanExerciseKey.IKey = { yaw: 0, pitch: 0, roll: 0, lift: 0, joints: {} };
const RAISED: IAutoMovieMotionHumanExerciseKey.IKey = {
  ...UPRIGHT,
  joints: { rightUpperLeg: [THIGH, 0, 0], rightLowerLeg: [72, 0, 0], rightFoot: [18, 0, 0] },
};
