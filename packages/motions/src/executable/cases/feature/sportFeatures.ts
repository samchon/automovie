import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryBoneIndex, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import {
  AutoMovieArchetypeBench,
  AutoMovieArchetypeSphericalBall,
} from "@automovie/archetypes";

import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../../../internal/jump/prepareHumanFootOffset";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanSport } from "../../../templates/activity/sport/AutoMovieMotionHumanSport";
import { FamilyCaseKit } from "../FamilyCaseKit";
import { ballStrikeCaseBall } from "../internal/ballStrikeCaseBall";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";

/**
 * A standing instep kick leaves a lying football still until the foot reaches
 * it and sends it away afterwards; a keeper's dive to either side takes off,
 * lands and ends low and to that side.
 */
export function sportFeatures(): readonly IMotionFeatureCase[] {
  return [
    kick(),
    dive("left"),
    dive("right"),
    sprintStart(),
    mimed("dig"),
    mimed("set"),
    mimed("throwIn"),
    slidingTackle(),
    fielding("catcherCrouch"),
    fielding("groundBall"),
    stepVault(),
    chestTrap(),
    thighTrap(),
    hammerTurn(),
  ];
}

/** A football hanging a radius ahead of the chest mark, as the header delivers it. */
function hanging(): IAutoMovieMotionHumanProp {
  return requireArchetypeFixture(
    ballStrikeCaseBall((radius) => ({ ...TRAP, z: TRAP.z + radius })),
  ).prop;
}

/**
 * The gallery's chest-to-thigh control: the chest trap drops the ball onto
 * the right thigh, raised on the left foot, which takes its speed at `trap`
 * and steps back down to a standing end.
 */
function thighTrap(): IMotionFeatureCase {
  const at = (action: string, event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action,
  });
  const ball = hanging();
  const upright = { yaw: 0, pitch: 0, roll: 0, lift: 0, joints: {} } as const;
  const raised = {
    ...upright,
    joints: { rightUpperLeg: [48, 0, 0], rightLowerLeg: [72, 0, 0], rightFoot: [18, 0, 0] },
  } as const;
  return {
    name: "sport-thigh-trap",
    location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 74, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    props: [ball],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        id: "chestTrap",
        location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 80, column: 9 },
        ...AutoMovieMotionHumanSport.chestTrap({ ball: ball.subject, point: TRAP, impact: 0.28, recovery: 0.035 }),
      })
      .play({
        id: "thighTrap",
        location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 85, column: 9 },
        ...AutoMovieMotionHumanSport.thighTrap({
          ball: ball.subject,
          side: "right",
          share: 0.55,
          gather: { seconds: 0.025, posture: upright },
          lift: { seconds: 0.04, posture: raised },
          receive: { seconds: 0.015, posture: raised },
          lower: { seconds: 0.24, posture: upright },
          settle: { seconds: 0.24, posture: upright },
        }),
      }),
    promises: [
      { type: "order", instants: [at("chestTrap", "trap"), at("thighTrap", "trap")] },
      {
        type: "height",
        subject: "a",
        bones: ["rightFoot"],
        during: { type: "at", instants: [at("thighTrap", "trap")] },
        minimum: 0,
      },
      {
        type: "travel",
        point: { type: "socket", subject: "a", socket: "soleLeft" },
        from: { type: "film", bound: "start" },
        to: { type: "film", bound: "end" },
        measure: "floor",
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SLIP,
      },
      { type: "end", base: "standing" },
    ],
  };
}

/**
 * A football hanging at chest height a hand ahead is trapped on the chest: it
 * stays where it hangs until `trap`, then drops, and both feet stay planted.
 */
function chestTrap(): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "chestTrap",
  });
  const ball = hanging();
  const centre: IMotionFeaturePoint = { type: "site", prop: ball.subject, site: "grip" };
  const start: IMotionFeatureCase.IFilm = { type: "film", bound: "start" };
  const end: IMotionFeatureCase.IFilm = { type: "film", bound: "end" };
  return {
    name: "sport-chest-trap",
    location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 136, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    props: [ball],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "chestTrap",
      location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 141, column: 7 },
      ...AutoMovieMotionHumanSport.chestTrap({ ball: ball.subject, point: TRAP, impact: 0.28, recovery: 0.4 }),
    }),
    promises: [
      { type: "order", instants: [at("prepare"), at("trap"), at("relax")] },
      {
        type: "travel",
        point: centre,
        from: start,
        to: at("trap"),
        measure: "distance",
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      {
        type: "travel",
        point: centre,
        from: at("trap"),
        to: end,
        measure: "height",
        maximum: -AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
      },
      ...(["soleLeft", "soleRight"] as const).map(
        (socket) =>
          ({
            type: "travel",
            point: { type: "socket", subject: "a", socket },
            from: start,
            to: end,
            measure: "floor",
            maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SLIP,
          }) as const,
      ),
    ],
  };
}

/**
 * The first whole turn of the gallery's hammer throw on the left foot, with
 * its marks and keys: the left heel bears on its mark, then the left ball on
 * its own, then the right sole plants on its mark, and the thrower ends
 * standing.
 */
function hammerTurn(): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "hammerTurn",
  });
  const mark = (point: IAutoMovieVector3, yaw: number) => {
    const half: number = (yaw * Math.PI) / 360;
    return {
      type: "world",
      transform: {
        position: point,
        rotation: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) },
      },
    } as const;
  };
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
  const spots = marks();
  const meets = (
    socket: "heelLeft" | "ballLeft" | "soleRight",
    point: IAutoMovieVector3,
    event: string,
  ): IMotionFeatureCase["promises"][number] => ({
    type: "meet",
    a: { type: "socket", subject: "a", socket },
    b: { type: "world", point },
    on: "floor",
    during: { type: "at", instants: [at(event)] },
  });
  return {
    name: "sport-hammer-turn",
    location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 227, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "hammerTurn",
      location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 231, column: 7 },
      ...AutoMovieMotionHumanSport.hammerTurn({
        pivot: "left",
        windup: { seconds: 0.62, posture: posture(0, 14) },
        turns: [
          {
            heel: { seconds: 0.38, posture: posture(-156, 16), target: mark(spots.heel, -65) },
            ball: { seconds: 0.38, posture: posture(-316, 13), target: mark(spots.ball, -242) },
            plant: { seconds: 0.16, posture: posture(-360, 11), target: mark(spots.plant, -360) },
          },
        ],
        recovery: { seconds: 0.68, posture: posture(-360, 6) },
      }),
    }),
    promises: [
      {
        type: "order",
        instants: [at("windup"), at("heel"), at("ball1"), at("plant1"), at("turn1")],
      },
      meets("heelLeft", spots.heel, "heel"),
      meets("ballLeft", spots.ball, "ball1"),
      meets("soleRight", spots.plant, "plant1"),
      { type: "end", base: "standing" },
    ],
  };
}

/**
 * The chest trap's contact point: the gallery striker's chest mark, 1.23 m up
 * and 0.16 m ahead of where the striker stands.
 */
const TRAP: IAutoMovieVector3 = { x: 0, y: 1.23, z: 0.16 };

/**
 * The gallery hammer throw's first marks, laid as it lays them but from this
 * body's own feet at rest: the left heel where it stands, the left ball a
 * heel-to-ball length ahead of it with the foot facing -156 degrees, and the
 * right sole at its standing offset from the left heel, placed from the next
 * heel a heel-to-ball length behind that ball.
 */
function marks(): Record<"heel" | "ball" | "plant", IAutoMovieVector3> {
  const body = FamilyCaseKit.body("m-average").body;
  const floor = (side: AutoMovieHumanSide, point: "heel" | "ball" | "sole"): IAutoMovieVector3 => {
    const foot: IAutoMovieVector3 = body.rest[AutoMovieGeometryBoneIndex[`${side}Foot`]]!;
    const offset: IAutoMovieVector3 = prepareHumanFootOffset(body, side, point)();
    return { x: foot.x + offset.x, y: 0, z: foot.z + offset.z };
  };
  const heel: IAutoMovieVector3 = floor("left", "heel");
  const rest: IAutoMovieVector3 = floor("left", "ball");
  const length: number = Math.hypot(rest.x - heel.x, rest.z - heel.z);
  const facing: number = (-156 * Math.PI) / 180;
  const ball: IAutoMovieVector3 = {
    x: heel.x + length * Math.sin(facing),
    y: 0,
    z: heel.z + length * Math.cos(facing),
  };
  const sole: IAutoMovieVector3 = floor("right", "sole");
  return {
    heel,
    ball,
    plant: { x: ball.x + sole.x - heel.x, y: 0, z: ball.z - length + sole.z - heel.z },
  };
}

/**
 * A step vault bears on the left palm and the right foot on a low top, crosses
 * it and stands beyond.
 */
function stepVault(): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "parkourVault",
  });
  return {
    name: "sport-step-vault",
    location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 308, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    props: [
      AutoMovieMotionHumanObject.prop({
        id: "bench",
        location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 313, column: 9 },
        subject: AutoMovieArchetypeBench.create({ location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 314, column: 51 },}),
        // Its length across the path, just ahead.
        frame: { position: { x: 0, y: 0, z: 0.6 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90) },
        fixed: true,
      }),
    ],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "parkourVault",
      location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 322, column: 7 },
      ...AutoMovieMotionHumanSport.parkourVault({ kind: "vault", over: { prop: "bench", point: "surface" } }),
    }),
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
    location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 370, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "slidingTackle",
      location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 374, column: 7 },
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
function fielding(kind: "catcherCrouch" | "groundBall"): IMotionFeatureCase {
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
    location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 423, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "baseball",
      location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 427, column: 7 },
      ...AutoMovieMotionHumanSport.baseball(
        kind === "catcherCrouch"
          ? // The catcher's target in the public contract's own example.
            { kind, hold: 0.5, glove: { x: 0.1, y: -0.3, z: 0.55 } }
          : { kind, hold: 0.5 },
      ),
    }),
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
        maximum: -0.2,
      },
      { type: "end", base: "standing" },
    ],
  };
}

/** A team skill that needs no ball runs its stroke and ends standing. */
function mimed(kind: "dig" | "set" | "throwIn"): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "ballSport",
  });
  return {
    name: `sport-ball-${kind}`,
    location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 463, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "ballSport",
      location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 467, column: 7 },
      ...AutoMovieMotionHumanSport.ballSport({ kind }),
    }),
    promises: [
      {
        type: "order",
        instants: [
          at("ready"),
          at("strokeStart"),
          at("stroke"),
          at("strokeEnd"),
          at("relax"),
        ],
      },
      { type: "end", base: "standing" },
    ],
  };
}

/** A block start: on the marks, set, away at the gun. */
function sprintStart(): IMotionFeatureCase {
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
    location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 511, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "athletics",
      location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 515, column: 7 },
      ...AutoMovieMotionHumanSport.athletics({ front: "left", hold: 1, drive: 0.35 }),
    }),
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

function kick(): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "kickBall",
  });
  const ball = football();
  return {
    name: "sport-kick-ball",
    location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 564, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    props: [ball],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "kickBall",
      location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 569, column: 7 },
      ...AutoMovieMotionHumanSport.kickBall({
        ball: ball.subject,
        foot: "right",
        backswing: 0.2,
        followThrough: 0.2,
        recovery: 0.4,
        speed: 5,
      }),
    }),
    promises: [
      {
        type: "order",
        instants: [
          at("ready"),
          at("strokeStart"),
          at("stroke"),
          at("strokeEnd"),
          at("relax"),
        ],
      },
      {
        type: "travel",
        point: { type: "site", prop: ball.subject, site: "grip" },
        from: { type: "film", bound: "start" },
        to: at("stroke"),
        measure: "distance",
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      {
        type: "travel",
        point: { type: "site", prop: ball.subject, site: "grip" },
        from: at("stroke"),
        to: { type: "film", bound: "end" },
        measure: "floor",
        minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
    ],
  };
}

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
    location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 620, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "goalkeeperDive",
      location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 624, column: 7 },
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

/** A football lying just ahead of the right foot. */
function football(): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop({
    id: "football",
    location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 661, column: 5 },
    subject: AutoMovieArchetypeSphericalBall.create(),
    frame: { position: { x: -0.1, y: 0, z: 0.3 }, rotation: AutoMovieGeometryQuaternion.identity() },
  });
}
