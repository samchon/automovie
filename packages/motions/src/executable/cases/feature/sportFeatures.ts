import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import {
  AutoMovieArchetypeBench,
} from "@automovie/archetypes";

import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanSport } from "../../../templates/activity/sport/AutoMovieMotionHumanSport";
import { captureBody } from "../captureBody";
import { requireValue } from "../requireValue";
import { ballStrikeCaseBall } from "../internal/ballStrikeCaseBall";
import { need } from "./need";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";

type Sprint = Omit<Extract<AutoMovieMotionHumanSport.ISprintStart, { drive: number }>, "on">;
type Fielding = Pick<Extract<AutoMovieMotionHumanSport.IBaseball, { kind: "catcherCrouch" }>, "throwing" | "set">;
interface ISportStage {
  football?: ballStrikeCaseBall.Declaration;
  kick?: AutoMovieMotionHumanSport.IDelivery;
  hammer?: Record<"heel" | "ball" | "plant", IAutoMovieMotionFrameTarget>;
  sprint?: Omit<Sprint, "front" | "hold" | "drive">;
  catcherCrouch?: Fielding;
  groundBall?: Fielding & { diameter: number };
  dig?: AutoMovieMotionHumanSport.ITeamStroke;
  set?: AutoMovieMotionHumanSport.ITeamStroke;
  throwIn?: AutoMovieMotionHumanSport.ITeamStroke;
  bench?: AutoMovieArchetypeBench.IParams & { seed?: number };
  vault?: Omit<Parameters<typeof AutoMovieMotionHumanSport.parkourVault>[0], "kind" | "over" | "hand">;
}

/**
 * A standing instep kick leaves a lying football still until the foot reaches
 * it and sends it away afterwards; a keeper's dive to either side takes off,
 * lands and ends low and to that side.
 */
export function sportFeatures(stage: ISportStage = {}): readonly IMotionFeatureCase[] {
  return [
    kick(stage),
    dive("left"),
    dive("right"),
    sprintStart(stage),
    mimed(stage, "dig"),
    mimed(stage, "set"),
    mimed(stage, "throwIn"),
    slidingTackle(),
    fielding(stage, "catcherCrouch"),
    fielding(stage, "groundBall"),
    stepVault(stage),
    chestTrap(stage),
    thighTrap(stage),
    hammerTurn(stage),
  ];
}

/** The traps share a chest mark. The kick starts on the floor. */
function football(stage: ISportStage, place: (radius: number) => IAutoMovieVector3) {
  const resolve = () => requireValue(ballStrikeCaseBall(place, "football",
    need(stage.football, "Missing football grip and seed or measured diameter and mass.")));
  let ball: ReturnType<typeof resolve> | undefined;
  return () => {
    if (ball === undefined) ball = resolve();
    return ball;
  };
}

/**
 * The gallery's chest-to-thigh control: the chest trap drops the ball onto
 * the right thigh, raised on the left foot, which takes its speed at `trap`
 * and steps back down to a standing end.
 */
function thighTrap(stage: ISportStage): IMotionFeatureCase {
  const at = (action: string, event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action,
  });
  const resolve = football(stage, (radius) => ({ ...TRAP, z: TRAP.z + radius }));
  const upright = { yaw: 0, pitch: 0, roll: 0, lift: 0, joints: {} } as const;
  const raised = {
    ...upright,
    joints: { rightUpperLeg: [48, 0, 0], rightLowerLeg: [72, 0, 0], rightFoot: [18, 0, 0] },
  } as const;
  return {
    name: "sport-thigh-trap",
    location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 87, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get props() { return [resolve().prop]; },
    get solids() { return { ball: resolve().shapes }; },
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        id: "chestTrap",
        location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 94, column: 9 },
        ...AutoMovieMotionHumanSport.chestTrap({ ball: "ball", point: TRAP, impact: 0.28, recovery: 0.035 }),
      })
      .play({
        id: "thighTrap",
        location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 99, column: 9 },
        ...AutoMovieMotionHumanSport.thighTrap({
          ball: "ball",
          side: "right",
          share: 0.55,
          // With the chest trap's 0.035 s these end sqrt(2 * 0.3 / 9.81) s
          // after its contact: the raised thigh takes the ball about 0.3 m
          // below the chest mark, an estimate from this body's leg.
          gather: { seconds: 0.066, posture: upright },
          lift: { seconds: 0.106, posture: raised },
          receive: { seconds: 0.04, posture: raised },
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
function chestTrap(stage: ISportStage): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "chestTrap",
  });
  const resolve = football(stage, (radius) => ({ ...TRAP, z: TRAP.z + radius }));
  const centre: IMotionFeaturePoint = { type: "site", prop: "ball", site: "grip" };
  const start: IMotionFeatureCase.IFilm = { type: "film", bound: "start" };
  const end: IMotionFeatureCase.IFilm = { type: "film", bound: "end" };
  return {
    name: "sport-chest-trap",
    location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 150, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get props() { return [resolve().prop]; },
    get solids() { return { ball: resolve().shapes }; },
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "chestTrap",
      location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 156, column: 7 },
      ...AutoMovieMotionHumanSport.chestTrap({ ball: "ball", point: TRAP, impact: 0.28, recovery: 0.4 }),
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
  let measured: { hipHalfWidth: number; footLength: number } | undefined;
  function measures(): { hipHalfWidth: number; footLength: number } {
    if (measured !== undefined) return measured;
    const compiler = new AutoMovieCompiler();
    try {
      const body = captureBody("m-average", {
        file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 240, column: 7,
      });
      measured = {
        hipHalfWidth: requireValue(compiler.model.product(body, { type: "bodyMeasure", name: "hipHalfWidth" })),
        footLength: requireValue(compiler.model.product(body, { type: "bodyMeasure", name: "footLength" })),
      };
      return measured;
    } finally {
      compiler.close();
    }
  }
  return {
    name: "sport-hammer-turn",
    location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 241, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get composition() {
      return AutoMovieMotionHumanChain.subject("a").play({
        id: "hammerTurn",
        location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 246, column: 9 },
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
    get promises(): IMotionFeatureCase["promises"] { return [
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
        offset: { x: -2 * measures().hipHalfWidth, z: 0.55 * measures().footLength },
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
    ]; },
  };
}

/**
 * The chest trap's contact point: the gallery striker's chest mark, 1.23 m up
 * and 0.16 m ahead of where the striker stands.
 */
const TRAP: IAutoMovieVector3 = { x: 0, y: 1.23, z: 0.16 };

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
    location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 293, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get props() {
      const { seed, ...bench } = need(stage.bench, "Vault needs bench dimensions and mass.");
      return [AutoMovieMotionHumanObject.prop({
        id: "bench",
        location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 299, column: 9 },
        subject: AutoMovieArchetypeBench.create(bench, seed),
        // Its length across the path, just ahead.
        frame: { position: { x: 0, y: 0, z: 0.6 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90) },
        fixed: true,
      })];
    },
    get composition() {
      return AutoMovieMotionHumanChain.subject("a").play({
        id: "parkourVault",
        location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 309, column: 9 },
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
    location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 358, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "slidingTackle",
      location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 362, column: 7 },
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
    location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 411, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get composition() {
      return AutoMovieMotionHumanChain.subject("a").play({
        id: "baseball",
        location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 416, column: 9 },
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
        maximum: -0.2,
      },
      { type: "end", base: "standing" },
    ],
  };
}

/** A team skill that needs no ball runs its stroke and ends standing. */
function mimed(stage: ISportStage, kind: "dig" | "set" | "throwIn"): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "ballSport",
  });
  return {
    name: `sport-ball-${kind}`,
    location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 453, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get composition() {
      const spec = need(stage[kind], kind + " needs body beats, arm goals and recovery.");
      const props: AutoMovieMotionHumanSport.ITeam = kind === "throwIn"
        ? { ...spec, kind: "throwIn" }
        : { ...spec, kind };
      return AutoMovieMotionHumanChain.subject("a").play({
        id: "ballSport",
        location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 458, column: 9 },
        ...AutoMovieMotionHumanSport.ballSport(props),
      });
    },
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
    location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 503, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get composition() {
      return AutoMovieMotionHumanChain.subject("a").play({
        id: "athletics",
        location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 508, column: 9 },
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

function kick(stage: ISportStage): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "kickBall",
  });
  const resolve = football(stage, (radius) => ({ x: -0.1, y: radius, z: 0.3 }));
  return {
    name: "sport-kick-ball",
    location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 558, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get props() { return [resolve().prop]; },
    get solids() { return { ball: resolve().shapes }; },
    get composition() {
      return AutoMovieMotionHumanChain.subject("a").play({
        id: "kickBall",
        location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 565, column: 9 },
        ...AutoMovieMotionHumanSport.kickBall({
          ball: "ball",
          ...need(stage.kick, "Kick needs contact speed and follow distance."),
          foot: "right",
          backswing: 0.2,
          followThrough: 0.2,
          recovery: 0.4,
          speed: 5,
        }),
      });
    },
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
        point: { type: "site", prop: "ball", site: "grip" },
        from: { type: "film", bound: "start" },
        to: at("stroke"),
        measure: "distance",
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      {
        type: "travel",
        point: { type: "site", prop: "ball", site: "grip" },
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
    location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 618, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "goalkeeperDive",
      location: { file: "packages/motions/src/executable/cases/feature/sportFeatures.ts", line: 622, column: 7 },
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
