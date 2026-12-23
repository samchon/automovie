import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTransform,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieBodyMeasure,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionPerformance,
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
  export interface IStage {
    paired?: catchFeatures.IStage;

    /** The throw of the variation capture, in place of the plain overarm style. */
    overarm?: Omit<AutoMovieMotionHumanThrowing.IStyledThrow, "side" | "ball" | "target">;
  }
}

/**
 * A ball held in one hand is thrown by each style from its name alone, to a receiver who
 * takes it in both palms or at a mark: the hand comes the way the style says, sends the
 * ball there itself with its palm behind it, and the ball meets the mark. Both feet stay
 * where they stood unless it is a windmill or a stride throw, which step the other foot
 * ahead before the release. A swing of the author's own is played as laid out, a staged
 * pass lets the ball go at its release frame with its stated speed, a paired catch takes a
 * chest pass, and a catch of a pass never placed is refused. The marks lie at the
 * performer's own chest height.
 */
export function throwFeatures(stage: throwFeatures.IStage = {}): readonly IMotionFeatureCase[] {
  return [
    styled("overarm", 6, "right"),
    styled("overarm", 6, "left"),
    styled("underarm", 4, "right"),
    styled("toss", 2.5, "left"),
    aimed("windmill", "right"),
    aimed("windmill", "left"),
    aimed("underarm", "right"),
    laidOut(),
    strided("right", undefined),
    strided("left", 0.5),
    passed(),
    caughtInOne(),
    fielded(),
    paired(stage.paired),
    {
      name: "throw-catch-unplaced",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      props: [THROW_CASE_BALL],
      solids: SOLIDS,
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "catchObject",
        location: here(),
        ...AutoMovieMotionHumanThrowing.catchObject({
          partner: { performer: "a", action: "delivery" }, ball: THROW_CASE_BALL.id, intercept: 1, give: GIVE,
        }),
      }),
      promises: [{ type: "refuse", axis: "against", value: "delivery" }],
    },
  ];
}

type Style = NonNullable<AutoMovieMotionHumanThrowing.IForm["style"]>;

/** A planted throw to a receiver some metres away, who takes the ball before the chest. */
function styled(style: Style, distance: number, side: AutoMovieHumanSide): IMotionFeatureCase {
  const release = at("throwObject", "release");
  return {
    name: `throw-${style}${side === "left" ? "-left" : ""}`,
    location: here(),
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: 0, y: 0, z: distance }, yaw: 180 },
    ],
    solids: SOLIDS,
    fitted(body) {
      const place = before(body, distance, 2 / 3);
      return {
        props: [heldIn(side), fixedSites.mark("mark", place)],
        composition: [
          AutoMovieMotionHumanChain.subject("a").play({
            id: "throwObject",
            location: here(),
            ...AutoMovieMotionHumanThrowing.throwBall({
              style, side, ball: THROW_CASE_BALL.id, target: world(place), tolerance: 0,
            }),
          }),
          AutoMovieMotionHumanChain.subject("b").play({
            id: "catchObject",
            location: here(),
            ...AutoMovieMotionHumanThrowing.catchObject({
              partner: { performer: "a", action: "throwObject" }, ball: THROW_CASE_BALL.id,
              intercept: { type: "crossing", point: place }, give: GIVE,
            }),
          }),
        ],
      };
    },
    promises: [
      ...thrown("throwObject", side),
      ...swung(style, side, "back"),
      { type: "launch", prop: THROW_CASE_BALL.id, from: release, target: MARK, to: received("contact"), within: AIM },
      { type: "meet", a: BALL, b: MARK, within: AIM, during: { type: "at", instants: [received("contact")] } },
      ...caught(release),
      ...planted(),
    ],
  };
}

/** A throw at a mark by `throwObject`, which a windmill steps into. */
function aimed(style: Style, side: AutoMovieHumanSide): IMotionFeatureCase {
  const strides = style === "windmill";
  const elevation = 20;
  return {
    name: `throw-object-${style}${side === "left" ? "-left" : ""}`,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    props: [heldIn(side)],
    solids: SOLIDS,
    fitted: (body) => ({
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "throwObject",
        location: here(),
        ...AutoMovieMotionHumanThrowing.throwObject({
          style, side, prop: THROW_CASE_BALL.id,
          aim: { type: "angle", elevation, target: world(before(body, FAR, 0)), tolerance: 0 },
        }),
      }),
    }),
    promises: [
      ...thrown("throwObject", side),
      ...swung(style, side, strides ? "plant" : "back"),
      leaves("throwObject", elevation),
      ...(strides ? stepped("throwObject", side, { measures: ["thigh", "shank"], minimum: 0.7, maximum: 0.8 }) : planted()),
    ],
  };
}

/** A swing of the author's own: one place beside the shoulder and the seconds to it. */
function laidOut(): IMotionFeatureCase {
  const elevation = 20;
  return {
    name: "throw-own-swing",
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    solids: SOLIDS,
    fitted(body) {
      const arm = body.upperArm + body.forearm;
      const place: IAutoMovieVector3 = { x: -body.shoulderHalfWidth, y: body.shoulderHeight + 0.25 * arm, z: 0.45 * arm };
      return {
        props: [THROW_CASE_BALL, fixedSites.mark("mark", place)],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "throwObject",
          location: here(),
          ...AutoMovieMotionHumanThrowing.throwObject({
            side: "right", prop: THROW_CASE_BALL.id, recover: 0.4,
            approach: [{ name: "deliver", length: 0.65, fixed: true, event: false }],
            swing: { start: "start", end: "end", follow: { metres: 0.2 }, point: world(place) },
            aim: { type: "angle", elevation, target: world(before(body, FAR, 0)), tolerance: 0 },
          }),
        }),
      };
    },
    promises: [
      ...thrown("throwObject", "right"),
      { type: "meet", a: BALL, b: MARK, during: { type: "at", instants: [at("throwObject", "release")] } },
      { type: "last", from: START, to: at("throwObject", "release"), minimum: 0.64, maximum: 0.66 },
      leaves("throwObject", elevation),
      ...planted(),
    ],
  };
}

/** A throw of a stated speed from a stride, of the form's length or a stated one. */
function strided(side: AutoMovieHumanSide, stride: number | undefined): IMotionFeatureCase {
  const release = at("strideThrow", "release");
  const speed = 8;
  return {
    name: `throw-stride${side === "left" ? "-left" : ""}`,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    props: [heldIn(side)],
    solids: SOLIDS,
    fitted: (body) => ({
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "strideThrow",
        location: here(),
        ...AutoMovieMotionHumanThrowing.strideThrow({
          side, ball: THROW_CASE_BALL.id, speed, target: before(body, FAR, 0), ...(stride === undefined ? {} : { stride }),
        }),
      }),
    }),
    promises: [
      ...thrown("strideThrow", side),
      ...swung("overarm", side, "plant", "strideThrow"),
      ...stepped("strideThrow", side, stride === undefined
        ? { measures: ["thigh", "shank"], minimum: 0.55, maximum: 0.65 }
        : { minimum: stride - SITE, maximum: stride + SITE }),
      {
        // The fall of a twentieth of a second turns its way and hardly lengthens it.
        type: "travel", point: BALL, from: release, to: { type: "after", of: release, seconds: 0.05 },
        minimum: 0.95 * speed * 0.05, maximum: 1.05 * speed * 0.05,
      },
    ],
  };
}

/** The way of the hand that names the style, from the farthest point behind to the release and on. */
function swung(style: Style, side: AutoMovieHumanSide, back: string, action: string = "throwObject"): readonly IMotionFeaturePromise[] {
  const release = at(action, "release");
  const palm: IMotionFeaturePoint = { type: "socket", socket: side === "left" ? "palmLeft" : "palmRight" };
  const shoulder: IMotionFeaturePoint = { type: "joint", bone: side === "left" ? "leftUpperArm" : "rightUpperArm" };
  /** How far past the shoulder the palm is, a share of the way between them. */
  const past = (instant: string, along: IAutoMovieVector3, minimum: number, maximum: number): IMotionFeaturePromise => ({
    type: "past", point: palm, of: shoulder, along, as: "share", minimum, maximum, during: { type: "at", instants: [at(action, instant)] },
  });
  const turned = (toward: IAutoMovieVector3, maximum: number): IMotionFeaturePromise =>
    ({ type: "faces", point: palm, toward, maximum, during: { type: "at", instants: [release] } });
  return [
    { type: "order", instants: [at(action, back), release, at(action, "followed")] },
    ...({
      overarm: [
        past(back, AHEAD, -1, -0.2), past(back, UP, 0.2, 1), past("release", AHEAD, 0.4, 1), past("release", UP, 0.3, 1),
        turned(AHEAD, 40),
      ],
      underarm: [
        past(back, AHEAD, -1, -0.3), past(back, UP, -1, -0.4), past("release", AHEAD, 0.3, 1), past("release", UP, -1, -0.5),
        turned({ x: 0, y: 0.8, z: 0.6 }, 40),
      ],
      toss: [past("release", AHEAD, 0.6, 1), past("release", UP, -0.7, 0), turned(UP, 30)],
      windmill: [
        past("front", AHEAD, 0.8, 1), past("top", UP, 0.85, 1), past(back, AHEAD, -1, -0.7), past("release", UP, -1, -0.8),
        turned(AHEAD, 40),
        { type: "order", instants: [at(action, "front"), at(action, "top"), at(action, back)] },
      ],
    } satisfies Record<Style, readonly IMotionFeaturePromise[]>)[style],
    // The empty hand goes on the way the ball has gone.
    { type: "travel", point: palm, from: release, to: at(action, "followed"), along: AHEAD, minimum: 0.03 },
  ];
}

/** The ball leaves at its elevation, less what it falls and what the hand stands beside the line in the first twentieth of a second. */
function leaves(action: string, elevation: number): IMotionFeaturePromise {
  const release = at(action, "release");
  return {
    type: "travel", point: BALL, from: release, to: { type: "after", of: release, seconds: 0.05 },
    along: AHEAD, as: "angle", minimum: elevation - 6, maximum: elevation + 3,
  };
}

/** The foot opposite the hand lands ahead before the release and is back at the end; the other one stays. */
function stepped(
  action: string, side: AutoMovieHumanSide,
  range: { minimum: number; maximum: number; measures?: readonly (keyof IAutoMovieBodyMeasure)[] },
): readonly IMotionFeaturePromise[] {
  const [stepping, standing] = side === "left" ? ["soleRight", "soleLeft"] as const : ["soleLeft", "soleRight"] as const;
  const end: IMotionFeatureCase.IFilm = { type: "film", bound: "end" };
  const { minimum, maximum, measures } = range;
  return [
    { type: "order", instants: [at(action, "plant"), at(action, "release")] },
    {
      type: "travel", point: { type: "socket", socket: stepping }, from: START, to: at(action, "plant"), along: AHEAD,
      minimum, maximum, ...(measures === undefined ? {} : { per: { measures } }),
    },
    { type: "travel", point: { type: "socket", socket: stepping }, from: START, to: end, measure: "floor", maximum: SITE },
    {
      type: "travel", point: { type: "socket", socket: standing }, from: START, to: end, measure: "floor",
      maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SLIP,
    },
  ];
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
      ...thrown("pass", "right"),
      { type: "meet", a: BALL, b: MARK, during: { type: "at", instants: [release] } },
      {
        type: "travel", point: BALL, from: release, to: { type: "after", of: release, seconds: 0.1 }, along: AHEAD,
        minimum: 0.1 * velocity.z - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        maximum: 0.1 * velocity.z + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
    ],
  };
}

/** A ball tossed to a partner, who takes it in the right hand alone. */
function caughtInOne(): IMotionFeatureCase {
  const release = at("throwObject", "release");
  const distance = 2.5;
  return {
    name: "throw-catch-one-hand",
    location: here(),
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: 0, y: 0, z: distance }, yaw: 180 },
    ],
    solids: SOLIDS,
    fitted(body) {
      const place = { ...before(body, distance, 2 / 3), x: body.shoulderHalfWidth };
      return {
        props: [THROW_CASE_BALL, fixedSites.mark("mark", place)],
        composition: [
          AutoMovieMotionHumanChain.subject("a").play({
            id: "throwObject", location: here(),
            ...AutoMovieMotionHumanThrowing.throwBall({ style: "toss", side: "right", ball: THROW_CASE_BALL.id, target: world(place) }),
          }),
          AutoMovieMotionHumanChain.subject("b").play({
            id: "catchObject", location: here(),
            ...AutoMovieMotionHumanThrowing.catchObject({
              hand: "right", partner: { performer: "a", action: "throwObject" }, ball: THROW_CASE_BALL.id,
              intercept: { type: "crossing", point: place }, give: GIVE,
            }),
          }),
        ],
      };
    },
    promises: [
      { type: "order", instants: [release, received("contact"), received("secured"), received("held")] },
      { type: "meet", a: BALL, b: MARK, within: AIM, during: { type: "at", instants: [received("contact")] } },
      { type: "custody", subject: "b", prop: THROW_CASE_BALL.id, during: { type: "at", instants: [received("held")] } },
      {
        type: "contact", subject: "b", part: "rightHand", with: THROW_CASE_BALL.id, open: true,
        during: { type: "at", instants: [received("secured"), received("held")] },
      },
      {
        type: "contact", subject: "b", part: "leftHand", with: THROW_CASE_BALL.id, open: false,
        during: { type: "between", from: received("contact"), to: received("held") },
      },
    ],
  };
}

/** A ball passed low, which a fielder takes at the bottom of a crouch in one bare hand. */
function fielded(): IMotionFeatureCase {
  const by = (event: string): IMotionFeatureCase.IEvent => ({ type: "event", subject: "b", event, action: "fieldGrounder" });
  const hips: IMotionFeaturePoint = { type: "joint", subject: "b", bone: "hips" };
  /** Seconds the ball flies until the hand takes it. */
  const flight = 0.3;
  return {
    name: "throw-field-grounder",
    location: here(),
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: -0.22, y: 0, z: 2.25 }, yaw: 180 },
    ],
    props: [THROW_CASE_BALL],
    solids: SOLIDS,
    composition: [
      AutoMovieMotionHumanChain.subject("a").play({
        id: "pass", location: here(),
        ...AutoMovieMotionHumanThrowing.pass({
          side: "right", ball: THROW_CASE_BALL.id, velocity: { x: 0, y: -0.5, z: 5 }, deliver: 0.65, recover: 0.4, follow: 0.08,
          release: {
            position: { x: -0.22, y: 1.35, z: 0.38 },
            rotation: AutoMovieGeometryTransform.facing({ x: 0, y: 0, z: 0 }, AHEAD, UP).rotation,
          },
        }),
      }),
      AutoMovieMotionHumanChain.subject("b").play({
        id: "fieldGrounder", location: here(),
        ...AutoMovieMotionHumanThrowing.fieldGrounder({
          side: "left", set: 0.95, hold: 0.8, relax: 0.5, knee: 55, pitch: 30,
          grounder: { partner: { performer: "a", action: "pass" }, ball: THROW_CASE_BALL.id, after: flight },
        }),
      }),
    ],
    promises: [
      { type: "order", instants: [by("set"), by("ready"), by("relax")] },
      { type: "last", from: at("pass", "release"), to: by("ready"), minimum: flight - 0.01, maximum: flight + 0.01 },
      {
        type: "contact", subject: "b", part: "leftHand", with: THROW_CASE_BALL.id, open: true,
        during: { type: "at", instants: [by("ready"), by("relax")] },
      },
      { type: "meet", a: { type: "socket", subject: "b", socket: "gripLeft" }, b: BALL, within: 0.03, during: { type: "at", instants: [by("ready")] } },
      { type: "custody", subject: "b", prop: THROW_CASE_BALL.id, during: { type: "at", instants: [by("relax")] } },
      // The knees bring the hips down by more than a tenth of a leg, and they stay there.
      ...["ready", "relax"].map((event): IMotionFeaturePromise => ({
        type: "travel", point: hips, from: START, to: by(event), measure: "height",
        per: { subject: "b", measures: ["thigh", "shank"] }, maximum: -0.1,
      })),
      ...(["soleLeft", "soleRight"] as const).map((socket): IMotionFeaturePromise => ({
        type: "travel", point: { type: "socket", subject: "b", socket }, from: START, to: { type: "film", bound: "end" }, measure: "floor",
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SLIP,
      })),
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

/** The ball gripped in the hand at the start, released, and free of it at the end. */
function thrown(action: string, side: AutoMovieHumanSide): readonly IMotionFeaturePromise[] {
  const end: IMotionFeatureCase.IFilm = { type: "film", bound: "end" };
  const grip = { type: "contact", part: `${side}Hand`, kind: "grip", with: THROW_CASE_BALL.id } as const;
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

/** The case's ball in one hand. */
function heldIn(side: AutoMovieHumanSide): IAutoMovieMotionPerformance.IProp {
  return { ...THROW_CASE_BALL, held: { subject: "a", side, site: "grip" } };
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

const START: IMotionFeatureCase.IFilm = { type: "film", bound: "start" };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const SITE = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;

/** Seconds a receiver spends on taking the ball's speed. */
const GIVE = 0.55;
const BALL: IMotionFeaturePoint = { type: "root", subject: THROW_CASE_BALL.id };
const MARK: IMotionFeaturePoint = { type: "site", prop: "mark", site: "at" };
const SOLIDS = { ball: [THROW_CASE_SPHERE] };

/** Metres to the mark of a throw nobody catches. */
const FAR = 4;

/** Metres the ball may pass off the mark, and a palm off the ball's surface. */
const AIM = 0.01;
const SKIN = 0.015;
