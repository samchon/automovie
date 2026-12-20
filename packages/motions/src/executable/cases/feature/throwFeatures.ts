import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanCourt } from "../../../templates/activity/sport/AutoMovieMotionHumanCourt";
import { AutoMovieMotionHumanThrowing } from "../../../templates/activity/sport/AutoMovieMotionHumanThrowing";
import { THROW_CASE_BALL, THROW_CASE_SPHERE } from "../THROW_CASE_BALL";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A ball held in the right hand is thrown at a mark by each style: the hand
 * holds it until the release and has let it go by the end, and the ball
 * leaves from the hand's grip. A throw at a mark keeps both feet where they
 * stood unless it is a windmill, which strides; a stride throw advances the
 * other foot by its stride before the release; a staged pass lets the ball go
 * at its release frame; a paired catch takes a chest pass in both palms, and a
 * catch of a pass never placed is refused.
 */
export function throwFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...STYLES.map(
      ([style, mark]): IMotionFeatureCase => ({
        name: `throw-${style}`,
        performers: [{ subject: "a", body: "m-average" }],
        props: [THROW_CASE_BALL],
        solids: { ball: [THROW_CASE_SPHERE] },
        composition: AutoMovieMotionHumanChain.subject("a").play({
          name: "throwObject",
          template: AutoMovieMotionHumanThrowing.throwBall,
          params: { style, ball: THROW_CASE_BALL.id, target: mark, side: "right" },
        }).node,
        promises: thrown("throwObject"),
      }),
    ),
    aimed("overarm"),
    aimed("windmill"),
    {
      name: "throw-stride",
      performers: [{ subject: "a", body: "m-average" }],
      props: [THROW_CASE_BALL],
      solids: { ball: [THROW_CASE_SPHERE] },
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "strideThrow",
        template: AutoMovieMotionHumanThrowing.strideThrow,
        params: {
          side: "right",
          ball: THROW_CASE_BALL.id,
          stride: STRIDE,
          target: MARK,
          speed: 8,
        },
      }).node,
      promises: [
        ...thrown("strideThrow"),
        { type: "order", instants: [at("strideThrow", "plant"), at("strideThrow", "release")] },
        {
          type: "travel",
          point: { type: "socket", subject: "a", socket: "soleLeft" },
          from: { type: "film", bound: "start" },
          to: at("strideThrow", "plant"),
          measure: "floor",
          minimum: STRIDE - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
          maximum: STRIDE + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
      ],
    },
    {
      name: "throw-pass",
      performers: [{ subject: "a", body: "m-average" }],
      props: [THROW_CASE_BALL],
      solids: { ball: [THROW_CASE_SPHERE] },
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "pass",
        template: AutoMovieMotionHumanThrowing.pass,
        params: {
          side: "right",
          ball: THROW_CASE_BALL.id,
          release: { position: RELEASE, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          velocity: { x: 0, y: 1, z: 5 },
          deliver: 0.3,
          recover: 0.3,
          follow: 0.2,
        },
      }).node,
      promises: [
        ...thrown("pass"),
        {
          type: "meet",
          a: { type: "site", prop: THROW_CASE_BALL.id, site: "grip" },
          b: { type: "world", point: RELEASE },
          during: { type: "at", instants: [at("pass", "release")] },
        },
      ],
    },
    paired(),
    {
      name: "throw-catch-unplaced",
      performers: [{ subject: "a", body: "m-average" }],
      props: [THROW_CASE_BALL],
      solids: { ball: [THROW_CASE_SPHERE] },
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "catchObject",
        template: AutoMovieMotionHumanThrowing.catchObject,
        params: { partner: "delivery", ball: THROW_CASE_BALL.id, intercept: 1 },
      }).node,
      promises: [{ type: "refuse", axis: "partner", value: "delivery" }],
    },
  ];
}

/** A throw at the mark by `throwObject`: planted feet, or a windmill's stride. */
function aimed(style: "overarm" | "windmill"): IMotionFeatureCase {
  const start: IMotionFeatureCase.IFilm = { type: "film", bound: "start" };
  const end: IMotionFeatureCase.IFilm = { type: "film", bound: "end" };
  return {
    name: `throw-object-${style}`,
    performers: [{ subject: "a", body: "m-average" }],
    props: [THROW_CASE_BALL],
    solids: { ball: [THROW_CASE_SPHERE] },
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: "throwObject",
      template: AutoMovieMotionHumanThrowing.throwObject,
      params: {
        target: { kind: "point", frame: "world", at: MARK },
        style,
        prop: THROW_CASE_BALL.id,
      },
    }).node,
    promises: [
      ...thrown("throwObject"),
      ...(style === "windmill"
        ? [
            {
              type: "travel",
              point: { type: "joint", subject: "a", bone: "hips" },
              from: start,
              to: end,
              measure: "floor",
              minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
            } as const,
          ]
        : (["soleLeft", "soleRight"] as const).map(
            (socket) =>
              ({
                type: "travel",
                point: { type: "socket", subject: "a", socket },
                from: start,
                to: end,
                measure: "floor",
                maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SLIP,
              }) as const,
          )),
    ],
  };
}

/** A chest pass from a partner taken in both palms by `catchObject`. */
function paired(): IMotionFeatureCase {
  const received = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "b",
    event,
    action: "catchObject",
  });
  return {
    name: "throw-catch-paired",
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 2.5 }, yaw: 180 },
    ],
    props: [THROW_CASE_BALL],
    solids: { ball: [THROW_CASE_SPHERE] },
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        name: "chestPass",
        anchor: "pass",
        template: AutoMovieMotionHumanCourt.chestPass,
        params: { prop: THROW_CASE_BALL.id, at: CATCH, flightDuration: FLIGHT },
      })
      .with(
        AutoMovieMotionHumanChain.subject("b").play({
          name: "catchObject",
          template: AutoMovieMotionHumanThrowing.catchObject,
          params: { partner: "pass", ball: THROW_CASE_BALL.id, intercept: FLIGHT },
          catching: { prop: THROW_CASE_BALL.id, hands: ["left", "right"] },
        }),
      ).node,
    promises: [
      {
        type: "order",
        instants: [
          { type: "event", subject: "a", event: "release", action: "chestPass" },
          received("contact"),
          received("secured"),
        ],
      },
      ...(["leftHand", "rightHand"] as const).map(
        (part) =>
          ({
            type: "contact",
            subject: "b",
            part,
            with: THROW_CASE_BALL.id,
            open: true,
            during: { type: "at", instants: [received("secured")] },
          }) as const,
      ),
    ],
  };
}

/** The ball gripped in the right hand at the start, released, and free at the end. */
function thrown(action: string): IMotionFeatureCase["promises"] {
  return [
    {
      type: "order",
      instants: [at(action, "release"), { type: "film", bound: "end" }],
    },
    {
      type: "contact",
      part: "rightHand",
      kind: "grip",
      with: THROW_CASE_BALL.id,
      open: true,
      during: { type: "at", instants: [{ type: "film", bound: "start" }] },
    },
    {
      type: "contact",
      part: "rightHand",
      kind: "grip",
      with: THROW_CASE_BALL.id,
      open: false,
      during: { type: "at", instants: [{ type: "film", bound: "end" }] },
    },
  ];
}

/** An event of the thrower's action. */
function at(action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action };
}

/** The marks the styles throw at, world metres, a chest's height ahead. */
const STYLES: readonly (readonly [
  AutoMovieMotionHumanThrowing.IStyledThrow["style"],
  IAutoMovieVector3,
])[] = [
  ["overarm", { x: 0, y: 1.3, z: 5.5 }],
  ["underarm", { x: 0, y: 1.3, z: 3.5 }],
  ["toss", { x: 0, y: 1.3, z: 2 }],
];

/** The mark of an aimed or stride throw, a chest's height 4 m ahead. */
const MARK: IAutoMovieVector3 = { x: 0, y: 1.3, z: 4 };

/** How far the stride throw's other foot advances, metres. */
const STRIDE: number = 0.5;

/** The staged pass's release place, beside the right shoulder ahead. */
const RELEASE: IAutoMovieVector3 = { x: -0.2, y: 1.2, z: 0.35 };

/** Where the partner's chest pass is aimed: chest height before the receiver. */
const CATCH: IAutoMovieVector3 = { x: 0, y: 1.2, z: 2.2 };

/** The pass's flight, seconds, which is also when the receiver meets it. */
const FLIGHT: number = 0.42;
