import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import {
  AutoMovieArchetypeBench,
} from "@automovie/archetypes";

import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanSport } from "../../../templates/activity/sport/AutoMovieMotionHumanSport";
import { need } from "./need";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

type Sprint = Omit<Extract<AutoMovieMotionHumanSport.ISprintStart, { drive: number }>, "on">;
type Fielding = Pick<Extract<AutoMovieMotionHumanSport.IBaseball, { kind: "catcherCrouch" }>, "throwing" | "set">;
interface ISportStage {
  hammer?: Record<"heel" | "ball" | "plant", IAutoMovieMotionFrameTarget>;
  sprint?: Omit<Sprint, "front" | "hold" | "drive">;
  catcherCrouch?: Fielding;
  groundBall?: Fielding & { diameter: number };
  bench?: AutoMovieArchetypeBench.IParams & { seed?: number };
  vault?: Omit<Parameters<typeof AutoMovieMotionHumanSport.parkourVault>[0], "kind" | "over" | "hand">;
}

/**
 * A keeper's dive to either side takes off, lands and ends low and to that side.
 * Fielders, setters and throwers from quiet standing bring their hands where
 * their act needs them, a sprinter leaves the blocks, and a hammer thrower turns
 * about heel and ball.
 */
export function sportFeatures(stage: ISportStage = {}): readonly IMotionFeatureCase[] {
  return [
    dive("left"),
    dive("right"),
    sprintStart(stage),
    slidingTackle(),
    fielding(stage, "catcherCrouch"),
    fielding(stage, "groundBall"),
    stepVault(stage),
    hammerTurn(stage),
  ];
}

/**
 * The first whole turn of the gallery's hammer throw on the left foot, with
 * its marks and keys: the left heel bears on its mark, then the left ball on
 * its own, then the right sole plants on its mark, and the thrower ends
 * standing.
 */
function hammerTurn(stage: ISportStage): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "hammerTurn",
  });
  const posture = (yaw: number, pitch: number) => ({
    yaw,
    pitch,
    roll: 0,
    lift: 0,
    joints: {
      leftUpperArm: [47, 30, 0], rightUpperArm: [50, -35, -45],
      leftLowerArm: [28, 0, 0], rightLowerArm: [60, 0, 0],
      leftUpperLeg: [13, 0, 0], rightUpperLeg: [16, 0, 0],
      leftLowerLeg: [23, 0, 0], rightLowerLeg: [26, 0, 0],
      leftFoot: [10, 0, 0], rightFoot: [10, 0, 0],
    },
  } as const);
  const marks = () => need(stage.hammer, "Hammer turn needs the left heel and ball and right sole marks for this performer.");
  const start: IMotionFeatureCase.IFilm = { type: "film", bound: "start" };
  return {
    name: "sport-hammer-turn",
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    get composition() {
      return AutoMovieMotionHumanChain.subject("a").play({
        id: "hammerTurn",
        location: here(),
        ...AutoMovieMotionHumanSport.hammerTurn({
          pivot: "left",
          windup: { seconds: 0.62, posture: posture(0, 14) },
          turns: [
            {
              heel: { seconds: 0.38, posture: posture(-156, 16), target: marks().heel },
              ball: { seconds: 0.38, posture: posture(-316, 13), target: marks().ball },
              plant: { seconds: 0.16, posture: posture(-360, 11), target: marks().plant },
            },
          ],
          recovery: { seconds: 0.68, posture: posture(-360, 6) },
        }),
      });
    },
    promises: [
      {
        type: "order",
        instants: [at("windup"), at("heel"), at("ball1"), at("plant1"), at("turn1")],
      },
      // The foot turns about the heel, so its ball ends where that turn takes it.
      {
        type: "turned",
        point: { type: "socket", subject: "a", socket: "ballLeft" },
        to: at("ball1"),
        of: { type: "socket", subject: "a", socket: "ballLeft" },
        from: start,
        about: { point: { type: "socket", subject: "a", socket: "heelLeft" }, at: start },
        degrees: -156,
      },
      // It then turns about the ball, and the free sole comes down beside where
      // that second turn takes the heel, by the target's shares of this body.
      {
        type: "turned",
        point: { type: "socket", subject: "a", socket: "soleRight" },
        to: at("plant1"),
        of: { type: "socket", subject: "a", socket: "heelLeft" },
        from: start,
        about: { point: { type: "socket", subject: "a", socket: "ballLeft" }, at: at("ball1") },
        degrees: -204,
        offset: { x: { hipHalfWidth: -2 }, z: { footLength: 0.55 } },
      },
      {
        type: "travel",
        point: { type: "socket", subject: "a", socket: "ballLeft" },
        from: at("ball1"),
        to: at("plant1"),
        measure: "floor",
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      {
        type: "travel",
        point: { type: "socket", subject: "a", socket: "heelLeft" },
        from: start,
        to: at("heel"),
        measure: "floor",
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      {
        type: "contact",
        part: "leftFoot",
        open: true,
        during: { type: "at", instants: [at("heel"), at("ball1")] },
      },
      {
        type: "contact",
        part: "rightFoot",
        open: true,
        during: { type: "at", instants: [at("plant1")] },
      },
      {
        type: "travel",
        point: { type: "socket", subject: "a", socket: "soleRight" },
        from: start,
        to: at("plant1"),
        measure: "floor",
        minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      { type: "end", base: "standing" },
    ],
  };
}

/**
 * A step vault bears on the left palm and the right foot on a low top, crosses
 * it and stands beyond.
 */
function stepVault(stage: ISportStage): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "parkourVault",
  });
  return {
    name: "sport-step-vault",
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    get props() {
      const { seed, ...bench } = need(stage.bench, "Vault needs bench dimensions and mass.");
      return [AutoMovieMotionHumanObject.prop({
        id: "bench",
        location: here(),
        subject: AutoMovieArchetypeBench.create(bench, seed),
        // Its length across the path, just ahead.
        frame: { position: { x: 0, y: 0, z: 0.6 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90) },
        fixed: true,
      })];
    },
    get composition() {
      return AutoMovieMotionHumanChain.subject("a").play({
        id: "parkourVault",
        location: here(),
        ...AutoMovieMotionHumanSport.parkourVault({ ...need(stage.vault, "Vault needs palm and foot depths, spread, clearance and landing."), hand: "left", kind: "vault", over: { prop: "bench", point: "surface" } }),
      });
    },
    promises: [
      {
        type: "order",
        instants: [
          at("palmBearing"),
          at("stepBearing"),
          at("throughLanded"),
          at("vaultStood"),
        ],
      },
      {
        type: "contact",
        part: "leftHand",
        open: true,
        during: { type: "at", instants: [at("stepBearing")] },
      },
      {
        type: "travel",
        point: { type: "joint", subject: "a", bone: "hips" },
        from: { type: "film", bound: "start" },
        to: at("vaultStood"),
        measure: "floor",
        minimum: 0.6,
      },
      { type: "end", base: "standing" },
    ],
  };
}

/** A forward hip slide from a push off both feet lands low and travels. */
function slidingTackle(): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "slidingTackle",
  });
  const start: IMotionFeatureCase.IFilm = { type: "film", bound: "start" };
  const hips: IMotionFeaturePoint = {
    type: "joint",
    subject: "a",
    bone: "hips",
  };
  return {
    name: "sport-sliding-tackle",
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "slidingTackle",
      location: here(),
      ...AutoMovieMotionHumanSport.slidingTackle({
        side: "right",
        lean: 0.2,
        feet: "both",
        push: 0.3,
        velocity: { x: 0, y: 1, z: 2.5 },
        friction: 0.6,
        settle: 1,
      }),
    }),
    promises: [
      { type: "order", instants: [at("flight"), at("touchdown")] },
      {
        type: "travel",
        point: hips,
        from: start,
        to: at("touchdown"),
        measure: "height",
        maximum: -0.3,
      },
      {
        type: "travel",
        point: hips,
        from: at("touchdown"),
        to: { type: "film", bound: "end" },
        measure: "floor",
        minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
    ],
  };
}

/** A fielder sinks into the position, holds it and stands again. */
function fielding(stage: ISportStage, kind: "catcherCrouch" | "groundBall"): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "baseball",
  });
  const start: IMotionFeatureCase.IFilm = { type: "film", bound: "start" };
  const hips: IMotionFeaturePoint = {
    type: "joint",
    subject: "a",
    bone: "hips",
  };
  return {
    name: `sport-baseball-${kind}`,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    get composition() {
      return AutoMovieMotionHumanChain.subject("a").play({
        id: "baseball",
        location: here(),
        ...AutoMovieMotionHumanSport.baseball(
          kind === "catcherCrouch"
            ? // The catcher's target in the public contract's own example.
              { ...need(stage.catcherCrouch, "Catcher needs throwing side and set time."), kind, hold: 0.5, glove: { x: 0.1, y: -0.3, z: 0.55 } }
            : { ...need(stage.groundBall, "Ground ball needs throwing side, set time and diameter."), kind, hold: 0.5 },
        ),
      });
    },
    promises: [
      {
        type: "order",
        instants: [at("set"), at("ready"), at("relax")],
      },
      {
        type: "travel",
        point: hips,
        from: start,
        to: at("ready"),
        measure: "height",
        // A catcher sits on the heels, a fielder with the thighs near level.
        per: { measures: ["thigh"] },
        maximum: kind === "catcherCrouch" ? -0.8 : -0.4,
      },
      ...(kind === "catcherCrouch" ? target(at("ready"), at("relax")) : scoop(at("ready"), at("relax"))),
      { type: "end", base: "standing" },
    ],
  };
}

/** The open glove is held out at the pitcher, half an arm before the chest. */
function target(from: IMotionFeatureCase.IEvent, to: IMotionFeatureCase.IEvent): readonly IMotionFeaturePromise[] {
  const during: IMotionFeatureCase.IBetween = { type: "between", from, to };
  const glove: IMotionFeaturePoint = { type: "socket", socket: "palmLeft" };
  return [
    {
      type: "past", point: glove, of: { type: "joint", bone: "chest" }, along: AHEAD,
      per: { measures: ["upperArm", "forearm"] }, minimum: 0.5, during,
    },
    { type: "faces", point: glove, toward: AHEAD, maximum: 30, during },
  ];
}

/** The fingers of the glove touch the ground, its palm is over it, and the other hand waits above. */
function scoop(from: IMotionFeatureCase.IEvent, to: IMotionFeatureCase.IEvent): readonly IMotionFeaturePromise[] {
  const during: IMotionFeatureCase.IBetween = { type: "between", from, to };
  const glove: IMotionFeaturePoint = { type: "socket", socket: "palmLeft" };
  const floor: IMotionFeaturePoint = { type: "world", point: { x: 0, y: 0, z: 0 }, normal: UP };
  return [
    { type: "meet", a: { type: "region", region: "middleTipLeft" }, b: floor, on: "surface", during },
    { type: "past", point: glove, of: floor, along: UP, minimum: 0, maximum: 0.1, during },
    { type: "past", point: { type: "socket", socket: "palmRight" }, of: glove, along: UP, minimum: 0, during },
    { type: "past", point: glove, of: { type: "joint", bone: "chest" }, along: AHEAD, minimum: 0, during },
  ];
}

/** A block start: on the marks, set, away at the gun. */
function sprintStart(stage: ISportStage): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "athletics",
  });
  const hips: IMotionFeaturePoint = {
    type: "joint",
    subject: "a",
    bone: "hips",
  };
  const hand = (
    part: "leftHand" | "rightHand",
    instant: IMotionFeatureCase.IEvent | IMotionFeatureCase.IFilm,
    open: boolean,
  ): IMotionFeatureCase["promises"][number] => ({
    type: "contact",
    part,
    open,
    during: { type: "at", instants: [instant] },
  });
  return {
    name: "sport-sprint-start",
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    get composition() {
      return AutoMovieMotionHumanChain.subject("a").play({
        id: "athletics",
        location: here(),
        ...AutoMovieMotionHumanSport.athletics({ ...need(stage.sprint, "Sprint needs measured leg length, start line, landmarks, body poses and phase times."), front: "left", hold: 1, drive: 0.35 }),
      });
    },
    promises: [
      {
        type: "order",
        instants: [
          at("onYourMarks"),
          at("set"),
          at("gun"),
          at("release"),
          at("rearBlockOff"),
          at("blockExit"),
        ],
      },
      // Table 2 of Cavedon et al. (2019), PLOS ONE 14:e0213979, anthropometry-driven setting: the
      // front knee holds a right angle and the rear one 117 degrees, within one standard deviation.
      knee("leftLowerLeg", 90, 10, at("set"), at("gun")),
      knee("rightLowerLeg", 117, 11, at("set"), at("gun")),
      ...(["left", "right"] as const).flatMap((side) => (["Thumb", "Index"] as const).map(
        (digit): IMotionFeaturePromise => ({
          type: "height", bones: [`${side}${digit}Distal`], minimum: -0.01, maximum: 0.01,
          during: { type: "between", from: at("set"), to: at("gun") },
        }),
      )),
      {
        // The centre of mass waits behind the line the hands stand on.
        type: "past", point: { type: "mass" }, of: { type: "socket", socket: "palmLeft" }, along: AHEAD, maximum: 0,
        during: { type: "between", from: at("set"), to: at("gun") },
      },
      hand("leftHand", at("set"), true),
      hand("rightHand", at("set"), true),
      hand("leftHand", at("blockExit"), false),
      hand("rightHand", at("blockExit"), false),
      {
        type: "travel",
        point: hips,
        from: at("onYourMarks"),
        to: at("set"),
        measure: "height",
        minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      {
        type: "travel",
        point: hips,
        from: at("gun"),
        to: at("blockExit"),
        measure: "floor",
        minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
    ],
  };
}

/** The inside angle of a knee holds within a range of degrees, a straight leg being 180. */
function knee(
  bone: "leftLowerLeg" | "rightLowerLeg", inside: number, within: number,
  from: IMotionFeatureCase.IEvent, to: IMotionFeatureCase.IEvent,
): IMotionFeaturePromise {
  return {
    type: "bend", bone, axis: "flexion", minimum: 180 - inside - within, maximum: 180 - inside + within,
    during: { type: "between", from, to },
  };
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

function dive(side: AutoMovieHumanSide): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "goalkeeperDive",
  });
  const start: IMotionFeatureCase.IFilm = { type: "film", bound: "start" };
  return {
    name: `sport-keeper-dive-${side}`,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "goalkeeperDive",
      location: here(),
      ...AutoMovieMotionHumanSport.goalkeeperDive({
        side,
        feet: "both",
        push: 0.3,
        // The performer's left is world +X.
        velocity: { x: side === "left" ? 2 : -2, y: 1.5, z: 0 },
        friction: 0.6,
        settle: 1,
      }),
    }),
    promises: [
      { type: "order", instants: [at("flight"), at("touchdown")] },
      {
        type: "travel",
        point: { type: "joint", subject: "a", bone: "hips" },
        from: start,
        to: at("touchdown"),
        measure: "height",
        maximum: -0.3,
      },
      {
        type: "travel",
        point: { type: "joint", subject: "a", bone: "hips" },
        from: start,
        to: at("touchdown"),
        measure: "floor",
        minimum: 0.3,
      },
    ],
  };
}
