import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import {
  AutoMovieArchetypeBench,
  AutoMovieArchetypeHammerThrow,
} from "@automovie/archetypes";

import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanSport } from "../../../templates/activity/sport/AutoMovieMotionHumanSport";
import { armed } from "../internal/armed";
import { need } from "./need";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

type Sprint = Omit<Extract<AutoMovieMotionHumanSport.ISprintStart, { drive: number }>, "on">;
type Fielding = Pick<Extract<AutoMovieMotionHumanSport.IBaseball, { kind: "catcherCrouch" }>, "throwing" | "set">;
interface ISportStage {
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
    hammerTurn("sport-hammer-turn", "left", 2, false),
    hammerTurn("sport-hammer-turn-right", "right", 1, false),
    hammerTurn("sport-hammer-throw", "left", 3, true),
  ];
}

/**
 * Turns of a hammer thrower by their number alone, toward the pivot foot. The foot turns
 * on its heel and then on its ball, the free foot lands beside it again, and the body
 * goes round once for each turn. Thrown, the hammer is in both hands until the end of the
 * last turn and flies off from there.
 */
function hammerTurn(name: string, pivot: AutoMovieHumanSide, turns: number, thrown: boolean): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => armed.at("hammerTurn", event);
  const way: 1 | -1 = pivot === "left" ? 1 : -1;
  const free: AutoMovieHumanSide = pivot === "left" ? "right" : "left";
  const socket = (point: "heel" | "ball" | "sole", side: AutoMovieHumanSide): IMotionFeaturePoint =>
    ({ type: "socket", subject: "a", socket: `${point}${side === "left" ? "Left" : "Right"}` });
  const finish = at(thrown ? "release" : `turn${turns}`);
  const start = at("start");
  const hammer: IMotionFeaturePoint = { type: "root", subject: "hammer" };
  const turning = {
    id: "hammerTurn", location: here(),
    ...AutoMovieMotionHumanSport.hammerTurn({
      pivot, turns, release: thrown,
      ...(thrown ? {
        implement: { prop: "hammer", hand: free, support: "handle", freedom: { type: "cylinder", axis: { x: 1, y: 0, z: 0 } } },
      } : {}),
    }),
  } as const;
  const each = Array.from({ length: turns }, (_, index) => index + 1);
  return {
    name,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    ...(thrown ? { props: [armed.prop("hammer", HAMMER(), free)] } : {}),
    composition: thrown
      ? armed.take("hammer", "handle", free).play(turning)
      : AutoMovieMotionHumanChain.subject("a").play(turning),
    promises: [
      {
        type: "order",
        instants: [
          at("heel"), ...each.flatMap((n) => [at(`ball${n}`), at(`plant${n}`), n === turns ? finish : at(`turn${n}`)]),
          { type: "film", bound: "end" },
        ],
      },
      // The foot turns about the heel, so its ball ends where that turn takes it, and the
      // heel then ends where the rest of the turn about the ball takes it.
      {
        type: "turned", point: socket("ball", pivot), to: at("ball1"), of: socket("ball", pivot), from: start,
        about: { point: socket("heel", pivot), at: start }, degrees: way * 156,
      },
      {
        type: "turned", point: socket("heel", pivot), to: at("plant1"), of: socket("heel", pivot), from: start,
        about: { point: socket("ball", pivot), at: at("ball1") }, degrees: way * 204,
      },
      { type: "travel", point: socket("heel", pivot), from: start, to: at("ball1"), measure: "floor", maximum: SITE },
      { type: "travel", point: socket("ball", pivot), from: at("ball1"), to: at("plant1"), measure: "floor", maximum: SITE },
      // A quarter turn in, the chest faces the side of the pivot foot.
      {
        type: "faces", point: { type: "region", subject: "a", region: "sternum" }, toward: { x: way, y: 0, z: 0 }, maximum: 60,
        during: { type: "at", instants: [{ type: "after", of: at("heel"), seconds: 0.2 }] },
      },
      {
        type: "circles", point: { type: "joint", subject: "a", bone: "rightUpperArm" },
        about: { type: "joint", subject: "a", bone: "hips" }, along: { x: 0, y: 1, z: 0 }, count: turns,
        during: { type: "between", from: at("heel"), to: finish },
      },
      // Each turn lands the free foot on its own side again, about as far as it stood.
      ...each.map((n): IMotionFeaturePromise => ({
        type: "past", point: socket("sole", "left"), of: socket("sole", "right"), along: { x: 1, y: 0, z: 0 },
        per: { measures: ["hipHalfWidth"] }, minimum: 1.4, maximum: 3, during: { type: "at", instants: [n === turns ? finish : at(`turn${n}`)] },
      })),
      // The thrower crosses the circle backward, by nearly two feet's lengths a turn.
      {
        type: "travel", point: socket("heel", pivot), from: start, to: finish, along: { x: 0, y: 0, z: -1 },
        per: { measures: ["footLength"] }, minimum: turns, maximum: 2 * turns,
      },
      ...each.slice(1).map((n): IMotionFeaturePromise => ({
        type: "last", from: at(`ball${n}`), to: at(`plant${n}`), minimum: 0.1, maximum: 0.36,
      })),
      ...(["left", "right"] as const).map((side): IMotionFeaturePromise => ({
        type: "contact", part: `${side}Foot`, open: true, during: { type: "at", instants: [finish] },
      })),
      {
        type: "contact", part: `${free}Foot`, open: false,
        during: { type: "at", instants: [{ type: "after", of: at("heel"), seconds: 0.2 }] },
      },
      ...(thrown ? [
        ...(["left", "right"] as const).map((side) => armed.held("hammer", at(`ball${turns}`), side)),
        ...(["left", "right"] as const).map((side): IMotionFeaturePromise => ({
          type: "contact", part: `${side}Hand`, kind: "grip", with: "hammer", open: false,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        })),
        // It leaves faster than a run, and upward.
        {
          type: "travel", point: hammer, from: finish, to: { type: "after", of: finish, seconds: 0.1 }, minimum: 0.4,
        },
        {
          type: "travel", point: hammer, from: finish, to: { type: "after", of: finish, seconds: 0.1 }, measure: "height",
          minimum: 0,
        },
      ] as const : []),
      { type: "end", base: "standing" },
    ],
  };
}

/** Metres a bearing point may stray from its mark. */
const SITE = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;

/** The men's hammer, at most 1.215 m long and 7.26 kg. */
const HAMMER = () => AutoMovieArchetypeHammerThrow.create({
  location: here(), kind: "men", id: "hammer", handleDiameter: 0.012, handleWidth: 0.11, wireDiameter: 0.003,
}, 1);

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
      // The feet go first, the head last, and the right hip is the lower one.
      ...(["left", "right"] as const).map((side): IMotionFeaturePromise => ({
        type: "past", point: { type: "joint", bone: `${side}Foot` }, of: hips, along: AHEAD, per: { measures: ["shank"] }, minimum: 0.5,
        during: { type: "at", instants: [at("touchdown")] },
      })),
      {
        type: "past", point: { type: "joint", bone: "head" }, of: hips, along: AHEAD, maximum: 0,
        during: { type: "at", instants: [at("touchdown")] },
      },
      lower("right", "UpperLeg", at("touchdown")),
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
      // The keeper lies on the side of the dive.
      lower(side, "UpperArm", at("touchdown")),
      lower(side, "UpperLeg", at("touchdown")),
    ],
  };
}

/** One of a pair of joints is the lower one. */
function lower(side: AutoMovieHumanSide, joint: "UpperArm" | "UpperLeg", instant: IMotionFeatureCase.IEvent): IMotionFeaturePromise {
  const other = side === "left" ? "right" : "left";
  return {
    type: "past", point: { type: "joint", bone: `${side}${joint}` }, of: { type: "joint", bone: `${other}${joint}` },
    along: UP, maximum: 0, during: { type: "at", instants: [instant] },
  };
}
