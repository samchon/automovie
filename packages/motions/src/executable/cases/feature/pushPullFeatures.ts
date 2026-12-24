import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanPushPull,
  IAutoMovieMotionPerformance,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanPropActs as Props } from "../../../templates/interaction/handling/AutoMovieMotionHumanPropActs";
import { rigidCaptureProp } from "../internal/rigidCaptureProp";
import { socialActCase } from "../internal/socialActCase";
import { toolCaseContact } from "../internal/toolCaseContact";
import { HAND_BREADTHS } from "../internal/bodyLengths";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";
import { AHEAD, gripOf, region, siteAt, touches, UP, X } from "./workCase";

const { at } = socialActCase;

const LOCATION = here();

/**
 * A sled with two posts is pushed, pulled backwards, dragged behind and pressed where
 * it stands, once with a next act that begins before the body is upright again. The posts stand a shoulder width apart at the height of the bent arms.
 */
export function pushPullFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...(["push", "pull", "drag"] as const).map((way) => travelling(`push-pull-${way}`, way, Props.FORCES.LIGHT)),
    travelling("push-pull-heavy", "push", Props.FORCES.MODERATE),
    pressing(), cut(), {
      // Hands that bear on a load cannot be cut away from it.
      ...cut(), name: "push-pull-press-cut-refused", composition: interrupted((SECONDS.set + 0.75) / WHOLE), promises: [{ type: "refuse", axis: "interruptedBy" }],
    },
  ];
}

/**
 * The next act begins halfway through the recovery from a hard press. The body goes on
 * upright over the stated seconds and does not jump into the new pose.
 */
function cut(): IMotionFeatureCase {
  const next: IMotionFeatureCase.IEvent = { type: "event", subject: "a", action: "next", event: "start" };
  const after = (seconds: number): IMotionFeatureCase.Instant => ({ type: "after", of: next, seconds });
  const neck = { type: "joint", bone: "neck" } as const;
  const hips = { type: "joint", bone: "hips" } as const;
  const frame = 1 / 24;
  return {
    ...staged("push-pull-press-cut", "ahead", PRESS, [
      { type: "order", instants: [actingEvent("press"), actingEvent("release"), next] },
      // The trunk still leans at the cut, moves little in the next frame and stands at the end of the blend.
      { type: "past", point: neck, of: hips, along: AHEAD, minimum: 0.35, per: HAND_BREADTHS, during: { type: "at", instants: [next] } },
      { type: "travel", point: neck, from: next, to: after(frame), maximum: 0.4, per: HAND_BREADTHS },
      { type: "past", as: "share", point: neck, of: hips, along: AHEAD, maximum: 0.1, during: { type: "at", instants: [after(BLEND + frame)] } },
      ...SIDES.map((side) => touches(side, "sled", false, { type: "at", instants: [{ type: "film", bound: "end" }] })),
      { type: "end", base: "standing" },
    ]),
    composition: interrupted((SECONDS.set + PRESS.duration + SECONDS.recover / 2) / WHOLE),
  };
}

/** The press cut at a share of its own length by a person who only stands. */
function interrupted(ratio: number): IMotionFeatureCase["composition"] {
  return AutoMovieMotionHumanChain.subject("a", LOCATION)
    .play({ id: "act", ...Props.pushPull(PRESS), interruptedBy: { performer: "a", action: "next" } })
    .until({ type: "share", ratio })
    .play({ id: "next", ...AutoMovieMotionHumanEveryday.stand({ hold: 1 }) });
}

/** The load goes the asked way with the body, both hands on it, and the trunk against its resistance. */
function travelling(name: string, way: IAutoMovieMotionHumanPushPull.Way, force: number): IMotionFeatureCase {
  const distance = 1.4;
  const direction: IAutoMovieVector3 = way === "pull" ? BACK : AHEAD;
  const during = actingDuring("roll", "release");
  const goes = { from: actingEvent("roll"), to: actingEvent("release"), along: direction, minimum: distance - SLIP, maximum: distance + SLIP };
  return staged(name, way === "drag" ? "behind" : "ahead", {
    prop: "sled", way, force, to: { x: 0, y: 0, z: direction.z * distance },
    steps: { lead: "right", length: 0.4, period: 0.65, swing: 0.65, lift: 0.05 }, ...SECONDS,
  }, [
    actingOrder("roll", "release"),
    { type: "travel", point: { type: "root" }, ...goes },
    { type: "travel", point: siteAt("sled", "left"), ...goes },
    leaning(way === "pull" ? BACK : AHEAD, force, during),
    ...SIDES.flatMap((side): readonly IMotionFeaturePromise[] => [
      touches(side, "sled", true, during),
      touches(side, "sled", false, actingAt("end")),
      { type: "meet", a: gripOf(side), b: siteAt("sled", side), during },
      // A hand that drags is behind the body and under its shoulder.
      ...(way === "drag" ? [
        { type: "past", point: gripOf(side), of: { type: "joint", bone: "hips" }, along: BACK, minimum: 0, during },
        { type: "past", point: gripOf(side), of: { type: "joint", bone: `${side}UpperArm` }, along: UP, maximum: 0, during },
      ] as const : []),
    ]),
    { type: "end", base: "standing" },
  ]);
}

/** Open palms bear on the near face of the posts for the asked time, and neither the load nor a foot moves. */
function pressing(): IMotionFeatureCase {
  const duration = 1.5;
  const during = actingDuring("press", "release");
  const frame = 1 / 24;
  return staged("push-pull-press", "ahead", {
    prop: "sled", way: "push", moves: false, force: Props.FORCES.LIGHT, duration, ...SECONDS,
  }, [
    actingOrder("press", "release"),
    { type: "last", from: actingEvent("press"), to: actingEvent("release"), minimum: duration - frame, maximum: duration + frame },
    leaning(AHEAD, Props.FORCES.LIGHT, during),
    ...SIDES.flatMap((side): readonly IMotionFeaturePromise[] => {
      const palm = region(side === "left" ? "palmLeft" : "palmRight");
      const post = siteAt("sled", side);
      return [
        touches(side, "sled", true, during),
        { type: "past", point: palm, of: post, along: BACK, minimum: RADIUS - SITE, maximum: RADIUS + SITE, during },
        { type: "past", point: palm, of: post, along: X, minimum: -SITE, maximum: SITE, during },
        { type: "faces", point: palm, toward: AHEAD, maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE, during },
        { type: "travel", point: post, from: actingEvent("start"), to: actingEvent("end"), maximum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT },
        { type: "travel", point: region(side === "left" ? "soleLeft" : "soleRight"), from: actingEvent("start"), to: actingEvent("release"), maximum: SITE },
      ];
    }),
    { type: "end", base: "standing" },
  ]);
}

/**
 * The neck is over a place ahead of the hips on this side.
 *
 * A body leans until its weight balances the force on its hands: 45.5 N is a sixteenth
 * of the weight of 75 kg. Half of that is asked, for the trunk alone.
 */
function leaning(along: IAutoMovieVector3, force: number, during: IMotionFeatureCase.IBetween): IMotionFeaturePromise {
  const quarter = (share: number): IMotionFeatureCase.IShare => ({ type: "share", from: during.from, to: during.to, share });
  return {
    type: "past", as: "share", point: { type: "joint", bone: "neck" }, of: { type: "joint", bone: "hips" }, along,
    minimum: force / WEIGHT / 2,
    during: { type: "between", from: quarter(0.25), to: quarter(0.75) },
  };
}

function staged(
  name: string, where: "ahead" | "behind", play: Props.IPushPull, promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return {
    name, location: LOCATION, promises,
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a", LOCATION).play({ id: "act", ...Props.pushPull(play) }),
    fitted(body) {
      const { prop, shapes } = sled(body, where, play.moves === false);
      return { props: [prop], solids: { sled: shapes } };
    },
  };
}

/** A sled of 65 lb with a post for each hand, its deck on the side away from the body. */
function sled(
  body: IAutoMovieBodyMeasure, where: "ahead" | "behind", fixed: boolean,
): { prop: IAutoMovieMotionPerformance.IProp; shapes: IAutoMoviePhysicalShape[] } {
  const [deck, grip] = [0.08, 0.2];
  const away: number = where === "ahead" ? 1 : -1;
  /** The middle of the hands lies half a forearm under the elbows. */
  const height: number = body.shoulderHeight - body.upperArm - body.forearm / 2;
  const half: number = (height + grip / 2 - deck) / 2;
  const post = (side: AutoMovieHumanSide): number => (side === "left" ? 1 : -1) * body.shoulderHalfWidth;
  const shapes: IAutoMoviePhysicalShape[] = [
    {
      id: "deck", kind: "box", material: "steel",
      halfExtents: { x: body.shoulderHalfWidth + RADIUS, y: deck / 2, z: body.forearm }, transform: at(0, deck / 2, away * body.forearm),
    },
    ...SIDES.map((side): IAutoMoviePhysicalShape => ({
      id: side, kind: "capsule", material: "steel", radius: RADIUS, halfLength: half - RADIUS, transform: at(post(side), deck + half, 0),
    })),
  ];
  return {
    shapes,
    prop: rigidCaptureProp(
      {
        id: "sled", location: LOCATION, points: {}, ...(fixed ? { fixed } : {}),
        // A bent arm ahead, or a hanging arm behind.
        frame: at(0, 0, body.forearm * (where === "ahead" ? 1.34 : -0.57)),
      },
      "sled", { mass: 29.5, centerOfMass: null, restitution: 0.1 }, shapes,
      SIDES.map((side) => toolCaseContact(side, "handle", { x: post(side), y: height, z: 0 }, { x: 0, y: 0, z: -away }, UP, {
        symmetry: "round", aperture: 2 * RADIUS, length: grip,
      })),
    ),
  };
}

const SIDES = ["left", "right"] as const;

const BACK: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };

/** Newtons that a person of 75 kg weighs. */
const WEIGHT: number = 75 * 9.81;

/** Metres from the axis of a post to its face. */
const RADIUS: number = 0.024;

/** Seconds to take the posts and to stand up from them. */
const SECONDS = { set: 0.6, recover: 0.5 } as const;

/** Seconds the pose left by a cut takes to fade. */
const BLEND = 0.4;

/** A hard press that another act may cut while the body recovers. */
const PRESS = {
  prop: "sled", way: "push", moves: false, force: Props.FORCES.MODERATE, duration: 1.5, blend: BLEND, ...SECONDS,
} as const;

/** Seconds of the whole press. */
const WHOLE: number = SECONDS.set + PRESS.duration + SECONDS.recover;

const SITE: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;

const SLIP: number = AutoMovieGeometryFilmToleranceOperations.FILM_SLIP;
