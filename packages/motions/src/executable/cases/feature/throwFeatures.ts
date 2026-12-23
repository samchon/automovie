import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanCourt } from "../../../templates/activity/sport/AutoMovieMotionHumanCourt";
import { AutoMovieMotionHumanThrowing } from "../../../templates/activity/sport/AutoMovieMotionHumanThrowing";
import { THROW_CASE_BALL } from "../THROW_CASE_BALL";
import { THROW_CASE_SPHERE } from "../internal/THROW_CASE_SPHERE";
import { fixedSites } from "../internal/fixedSites";
import type { catchFeatures } from "./catchFeatures";
import { MissingMotionFeatureInput } from "./MissingMotionFeatureInput";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

export namespace throwFeatures {
  /** How the hand comes to the release, and how high the ball leaves it. */
  export type ISwing = Omit<AutoMovieMotionHumanThrowing.IStyledThrow, "side" | "ball" | "target">;

  export interface IStage {
    styles?: Partial<Record<(typeof STYLES)[number][0], ISwing>>;
    overarm?: ISwing;
    windmill?: ISwing & { stride: number };
    stride?: Pick<AutoMovieMotionHumanThrowing.IStrideThrow, "swing" | "strideSeconds" | "plantSeconds" | "recover" | "attitude">;
    paired?: catchFeatures.IStage;
    /** Seconds a receiver spends on taking the ball's speed. */
    give?: number;
  }
}

/**
 * A ball held in the right hand is thrown at a mark by each style to a receiver
 * who takes it in both palms: the hand sends it there itself and the ball meets
 * the mark. A throw at a mark keeps both feet where they stood unless it is a
 * windmill, which strides; a stride throw advances the other foot by its stride
 * before the release; a staged pass lets the ball go at its release frame with
 * its stated speed; a paired catch takes a chest pass, and a catch of a pass
 * never placed is refused. The marks lie at the performer's own chest height.
 */
export function throwFeatures(stage: throwFeatures.IStage = {}): readonly IMotionFeatureCase[] {
  return [
    ...STYLES.map(([style, distance]) => styled(style, distance, stage)),
    aimed("overarm", stage),
    aimed("windmill", stage),
    strided(stage),
    passed(),
    paired(stage.paired),
    {
      name: "throw-catch-unplaced",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      props: [THROW_CASE_BALL],
      solids: SOLIDS,
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "catchObject",
          location: here(),
          ...AutoMovieMotionHumanThrowing.catchObject({
            partner: { performer: "a", action: "delivery" }, ball: THROW_CASE_BALL.id, intercept: 1, give: giving(stage),
          }),
        });
      },
      promises: [{ type: "refuse", axis: "against", value: "delivery" }],
    },
  ];
}

/** A planted throw to a receiver some metres away, who takes the ball before the chest. */
function styled(
  style: (typeof STYLES)[number][0],
  distance: number,
  stage: throwFeatures.IStage,
): IMotionFeatureCase {
  const release = at("throwObject", "release");
  return {
    name: `throw-${style}`,
    location: here(),
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: 0, y: 0, z: distance }, yaw: 180 },
    ],
    solids: SOLIDS,
    fitted(body) {
      const input = stage.styles?.[style];
      if (input === undefined) throw new MissingMotionFeatureInput("Missing authored throw swing, elevation and timing.");
      const place = before(body, distance, 2 / 3);
      return {
        props: [THROW_CASE_BALL, fixedSites.mark("mark", place)],
        composition: [
          AutoMovieMotionHumanChain.subject("a").play({
            id: "throwObject",
            location: here(),
            ...AutoMovieMotionHumanThrowing.throwBall({
              ...input, side: "right", ball: THROW_CASE_BALL.id, target: world(place), tolerance: 0,
            }),
          }),
          AutoMovieMotionHumanChain.subject("b").play({
            id: "catchObject",
            location: here(),
            ...AutoMovieMotionHumanThrowing.catchObject({
              partner: { performer: "a", action: "throwObject" }, ball: THROW_CASE_BALL.id,
              intercept: { type: "crossing", point: place }, give: giving(stage),
            }),
          }),
        ],
      };
    },
    promises: [
      ...thrown("throwObject"),
      { type: "launch", prop: THROW_CASE_BALL.id, from: release, target: MARK, to: received("contact"), within: AIM },
      { type: "meet", a: BALL, b: MARK, within: AIM, during: { type: "at", instants: [received("contact")] } },
      ...caught(release),
      ...planted(),
    ],
  };
}

/** A throw at the mark by `throwObject`: planted feet, or a windmill's stride. */
function aimed(style: "overarm" | "windmill", stage: throwFeatures.IStage): IMotionFeatureCase {
  const release = at("throwObject", "release");
  return {
    name: `throw-object-${style}`,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    props: [THROW_CASE_BALL],
    solids: SOLIDS,
    fitted(body) {
      const input = stage[style];
      if (input === undefined) throw new MissingMotionFeatureInput("Missing authored throw swing, elevation and timing.");
      return {
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "throwObject",
          location: here(),
          ...AutoMovieMotionHumanThrowing.throwObject({
            swing: input.swing, approach: input.approach, recover: input.recover,
            ...(input.attitude === undefined ? {} : { attitude: input.attitude }),
            ...(style === "windmill" && stage.windmill ? { stride: stage.windmill.stride } : {}),
            aim: { type: "angle", elevation: input.angle, target: world(before(body, FAR, 0)), tolerance: 0 },
            side: "right",
            prop: THROW_CASE_BALL.id,
          }),
        }),
      };
    },
    get promises(): IMotionFeatureCase["promises"] {
      const input = stage[style];
      if (input === undefined) throw new MissingMotionFeatureInput("Missing authored throw swing, elevation and timing.");
      return [
        ...thrown("throwObject"),
        {
          // It leaves at its elevation, less what it falls and what the hand stands beside the line in the first twentieth of a second.
          type: "travel", point: BALL, from: release, to: { type: "after", of: release, seconds: 0.05 },
          along: AHEAD, as: "angle", minimum: input.angle - 6, maximum: input.angle + 3,
        },
        ...(style === "overarm" ? planted() : [{
          type: "travel", point: { type: "socket", socket: "soleLeft" }, from: START, to: release, measure: "floor",
          minimum: (stage.windmill?.stride ?? 0) - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
          maximum: (stage.windmill?.stride ?? 0) + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        } as const]),
      ];
    },
  };
}

/** A throw of a stated speed from a stride of a stated length. */
function strided(stage: throwFeatures.IStage): IMotionFeatureCase {
  const release = at("strideThrow", "release");
  const stride = 0.5;
  const speed = 8;
  return {
    name: "throw-stride",
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    props: [THROW_CASE_BALL],
    solids: SOLIDS,
    fitted(body) {
      if (stage.stride === undefined) throw new MissingMotionFeatureInput("Missing authored stride swing and timing.");
      return {
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "strideThrow",
          location: here(),
          ...AutoMovieMotionHumanThrowing.strideThrow({
            ...stage.stride, side: "right", ball: THROW_CASE_BALL.id, stride, speed, target: before(body, FAR, 0),
          }),
        }),
      };
    },
    promises: [
      ...thrown("strideThrow"),
      { type: "order", instants: [at("strideThrow", "plant"), release] },
      {
        type: "travel", point: { type: "socket", socket: "soleLeft" }, from: START, to: at("strideThrow", "plant"), measure: "floor",
        minimum: stride - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        maximum: stride + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      {
        // The fall of a twentieth of a second turns its way and hardly lengthens it.
        type: "travel", point: BALL, from: release, to: { type: "after", of: release, seconds: 0.05 },
        minimum: 0.95 * speed * 0.05, maximum: 1.05 * speed * 0.05,
      },
    ],
  };
}

/** A ball let go beside the shoulder at a stated place with a stated velocity. */
function passed(): IMotionFeatureCase {
  const release = at("pass", "release");
  const velocity: IAutoMovieVector3 = { x: 0, y: 1, z: 5 };
  return {
    name: "throw-pass",
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    solids: SOLIDS,
    fitted(body) {
      const place: IAutoMovieVector3 = {
        x: -body.shoulderHalfWidth, y: body.shoulderHeight, z: (2 / 3) * (body.upperArm + body.forearm),
      };
      return {
        props: [THROW_CASE_BALL, fixedSites.mark("mark", place)],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "pass",
          location: here(),
          ...AutoMovieMotionHumanThrowing.pass({
            side: "right",
            ball: THROW_CASE_BALL.id,
            release: {
              position: place,
              rotation: AutoMovieGeometryTransform.facing({ x: 0, y: 0, z: 0 }, AHEAD, { x: 0, y: 1, z: 0 }).rotation,
            },
            velocity,
            deliver: 0.3,
            recover: 0.3,
            follow: 0.2,
          }),
        }),
      };
    },
    promises: [
      ...thrown("pass"),
      { type: "meet", a: BALL, b: MARK, during: { type: "at", instants: [release] } },
      {
        type: "travel", point: BALL, from: release, to: { type: "after", of: release, seconds: 0.1 }, along: AHEAD,
        minimum: 0.1 * velocity.z - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        maximum: 0.1 * velocity.z + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
    ],
  };
}

/** A chest pass from a partner taken in both palms by `catchObject`. */
function paired(stage?: catchFeatures.IStage): IMotionFeatureCase {
  const distance = 2.5;
  /** Seconds the pass flies, which is also when the receiver meets it. */
  const flight = 0.42;
  const release = at("chestPass", "release");
  return {
    name: "throw-catch-paired",
    location: here(),
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: 0, y: 0, z: distance }, yaw: 180 },
    ],
    solids: SOLIDS,
    fitted(body) {
      if (!stage) throw new MissingMotionFeatureInput("Missing chest pass timing, pose, palm marks and catch give duration.");
      const place = before(body, distance, 1 / 2);
      return {
        props: [THROW_CASE_BALL, fixedSites.mark("mark", place)],
        composition: [
          AutoMovieMotionHumanChain.subject("a").play({
            id: "chestPass",
            location: here(),
            ...AutoMovieMotionHumanCourt.chestPass({ ...stage.pass, prop: THROW_CASE_BALL.id, at: place, flightDuration: flight }),
          }),
          AutoMovieMotionHumanChain.subject("b").play({
            id: "catchObject",
            location: here(),
            ...AutoMovieMotionHumanThrowing.catchObject({
              partner: { performer: "a", action: "chestPass" }, ball: THROW_CASE_BALL.id, intercept: flight, give: stage.give,
            }),
          }),
        ],
      };
    },
    promises: [
      { type: "last", from: release, to: received("contact"), minimum: flight - 0.01, maximum: flight + 0.01 },
      { type: "meet", a: BALL, b: MARK, within: AIM, during: { type: "at", instants: [received("contact")] } },
      ...caught(release),
    ],
  };
}

/** The ball gripped in the right hand at the start, released, and free of it at the end. */
function thrown(action: string): readonly IMotionFeaturePromise[] {
  const end: IMotionFeatureCase.IFilm = { type: "film", bound: "end" };
  const grip = { type: "contact", part: "rightHand", kind: "grip", with: THROW_CASE_BALL.id } as const;
  return [
    { type: "order", instants: [at(action, "release"), end] },
    { ...grip, open: true, during: { type: "at", instants: [START] } },
    { ...grip, open: false, during: { type: "at", instants: [end] } },
  ];
}

/** Both palms close on the ball's surface as it comes, stay on it, and it is the receiver's. */
function caught(release: IMotionFeatureCase.Instant): readonly IMotionFeaturePromise[] {
  return [
    { type: "order", instants: [release, received("contact"), received("secured"), received("held")] },
    { type: "custody", subject: "b", prop: THROW_CASE_BALL.id, during: { type: "at", instants: [received("held")] } },
    ...(["Left", "Right"] as const).flatMap((side): readonly IMotionFeaturePromise[] => [
      {
        type: "contact", subject: "b", part: side === "Left" ? "leftHand" : "rightHand", with: THROW_CASE_BALL.id, open: true,
        during: { type: "at", instants: [received("secured"), received("held")] },
      },
      {
        type: "apart", a: { type: "socket", subject: "b", socket: `palm${side}` }, b: BALL,
        minimum: THROW_CASE_SPHERE.radius - SKIN, maximum: THROW_CASE_SPHERE.radius + SKIN,
        during: { type: "between", from: received("contact"), to: received("held") },
      },
    ]),
  ];
}

/** Both feet stay where they stood. */
function planted(): readonly IMotionFeaturePromise[] {
  return (["soleLeft", "soleRight"] as const).map((socket) => ({
    type: "travel", point: { type: "socket", socket }, from: START, to: { type: "film", bound: "end" }, measure: "floor",
    maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SLIP,
  }));
}

/** Chest high on the way to a place some metres ahead, short of it by a share of an arm. */
function before(body: IAutoMovieBodyMeasure, distance: number, share: number): IAutoMovieVector3 {
  return { x: 0, y: body.chestHeight, z: distance - share * (body.upperArm + body.forearm) };
}

function giving(stage: throwFeatures.IStage): number {
  if (stage.give === undefined) throw new MissingMotionFeatureInput("Missing authored catch give duration.");
  return stage.give;
}

function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTargetWorld {
  return { type: "world", transform: { position, rotation: AutoMovieGeometryQuaternion.identity() } };
}

/** An event of the thrower's action. */
function at(action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action };
}

/** An event of the receiver's catch. */
function received(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "b", event, action: "catchObject" };
}

/** Each style and the metres to its receiver. */
const STYLES = [["overarm", 6], ["underarm", 4], ["toss", 2.5]] as const;

const START: IMotionFeatureCase.IFilm = { type: "film", bound: "start" };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const BALL: IMotionFeaturePoint = { type: "root", subject: THROW_CASE_BALL.id };
const MARK: IMotionFeaturePoint = { type: "site", prop: "mark", site: "at" };
const SOLIDS = { ball: [THROW_CASE_SPHERE] };

/** Metres to the mark of a throw nobody catches. */
const FAR = 4;

/** Metres the ball may pass off the mark, and a palm off the ball's surface. */
const AIM = 0.01;
const SKIN = 0.015;
