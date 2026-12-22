import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTransform,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanCourt } from "../../../templates/activity/sport/AutoMovieMotionHumanCourt";
import { AutoMovieMotionHumanThrowing } from "../../../templates/activity/sport/AutoMovieMotionHumanThrowing";
import { THROW_CASE_BALL } from "../THROW_CASE_BALL";
import { THROW_CASE_SPHERE } from "../internal/THROW_CASE_SPHERE";
import type { catchFeatures } from "./catchFeatures";
import { MissingMotionFeatureInput } from "./MissingMotionFeatureInput";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

type Swing = Omit<AutoMovieMotionHumanThrowing.IStyledThrow, "side" | "ball" | "target">;

interface IStaging {
  styles?: Partial<Record<(typeof STYLES)[number][0], Swing>>;
  overarm?: Swing;
  windmill?: Swing & { stride: number };
  stride?: Pick<AutoMovieMotionHumanThrowing.IStrideThrow, "swing" | "strideSeconds" | "plantSeconds" | "recover" | "attitude">;
  paired?: catchFeatures.IStage;
  unplacedGive?: number;
}

/**
 * A ball held in the right hand is thrown at a mark by each style: the hand
 * holds it until the release and has let it go by the end, and the ball
 * leaves from the hand's grip. A throw at a mark keeps both feet where they
 * stood unless it is a windmill, which strides; a stride throw advances the
 * other foot by its stride before the release; a staged pass lets the ball go
 * at its release frame; a paired catch takes a chest pass in both palms, and a
 * catch of a pass never placed is refused.
 */
export function throwFeatures(stage: IStaging = {}): readonly IMotionFeatureCase[] {
  return [
    ...STYLES.map(
      ([style, mark]): IMotionFeatureCase => ({
        name: `throw-${style}`,
        location: { file: "packages/motions/src/executable/cases/feature/throwFeatures.ts", line: 36, column: 9 },
        performers: [{ subject: "a", body: "m-average" }],
        props: [THROW_CASE_BALL],
        solids: { ball: [THROW_CASE_SPHERE] },
        get composition() {
          const input = stage.styles?.[style];
          if (input === undefined) throw new MissingMotionFeatureInput("Missing authored throw swing, elevation and timing.");
          return AutoMovieMotionHumanChain.subject("a").play({
            id: "throwObject",
            location: { file: "packages/motions/src/executable/cases/feature/throwFeatures.ts", line: 45, column: 13 },
            ...AutoMovieMotionHumanThrowing.throwBall({
              ...input,
              ball: THROW_CASE_BALL.id,
              target: { type: "world", transform: { position: mark, rotation: AutoMovieGeometryQuaternion.identity() } },
              side: "right",
              tolerance: 0,
            }),
          });
        },
        promises: thrown("throwObject"),
      }),
    ),
    aimed("overarm", stage),
    aimed("windmill", stage),
    {
      name: "throw-stride",
      location: { file: "packages/motions/src/executable/cases/feature/throwFeatures.ts", line: 61, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [THROW_CASE_BALL],
      solids: { ball: [THROW_CASE_SPHERE] },
      get composition() {
        const input = stage.stride;
        if (input === undefined) throw new MissingMotionFeatureInput("Missing authored stride swing and timing.");
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "strideThrow",
          location: { file: "packages/motions/src/executable/cases/feature/throwFeatures.ts", line: 70, column: 11 },
          ...AutoMovieMotionHumanThrowing.strideThrow({
            ...input,
            side: "right",
            ball: THROW_CASE_BALL.id,
            stride: STRIDE,
            target: MARK,
            speed: 8,
          }),
        });
      },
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
      location: { file: "packages/motions/src/executable/cases/feature/throwFeatures.ts", line: 97, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [THROW_CASE_BALL],
      solids: { ball: [THROW_CASE_SPHERE] },
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "pass",
        location: { file: "packages/motions/src/executable/cases/feature/throwFeatures.ts", line: 103, column: 9 },
        ...AutoMovieMotionHumanThrowing.pass({
          side: "right",
          ball: THROW_CASE_BALL.id,
          release: {
            position: RELEASE,
            rotation: AutoMovieGeometryTransform.facing(
              { x: 0, y: 0, z: 0 },
              { x: 0, y: 0, z: 1 },
              { x: 0, y: 1, z: 0 },
            ).rotation,
          },
          velocity: { x: 0, y: 1, z: 5 },
          deliver: 0.3,
          recover: 0.3,
          follow: 0.2,
        }),
      }),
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
    paired(stage.paired),
    {
      name: "throw-catch-unplaced",
      location: { file: "packages/motions/src/executable/cases/feature/throwFeatures.ts", line: 127, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [THROW_CASE_BALL],
      solids: { ball: [THROW_CASE_SPHERE] },
      get composition() {
        const input = stage.unplacedGive;
        if (input === undefined) throw new MissingMotionFeatureInput("Missing authored catch give duration.");
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "catchObject",
          location: { file: "packages/motions/src/executable/cases/feature/throwFeatures.ts", line: 136, column: 11 },
          ...AutoMovieMotionHumanThrowing.catchObject({ partner: { performer: "a", action: "delivery" }, ball: THROW_CASE_BALL.id, intercept: 1, give: input }),
        });
      },
      promises: [{ type: "refuse", axis: "against", value: "delivery" }],
    },
  ];
}

/** A throw at the mark by `throwObject`: planted feet, or a windmill's stride. */
function aimed(style: "overarm" | "windmill", stage: IStaging): IMotionFeatureCase {
  const start: IMotionFeatureCase.IFilm = { type: "film", bound: "start" };
  const end: IMotionFeatureCase.IFilm = { type: "film", bound: "end" };
  return {
    name: `throw-object-${style}`,
    location: { file: "packages/motions/src/executable/cases/feature/throwFeatures.ts", line: 151, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    props: [THROW_CASE_BALL],
    solids: { ball: [THROW_CASE_SPHERE] },
    get composition() {
      const input = stage[style];
      if (input === undefined) throw new MissingMotionFeatureInput("Missing authored throw swing, elevation and timing.");
      return AutoMovieMotionHumanChain.subject("a").play({
        id: "throwObject",
        location: { file: "packages/motions/src/executable/cases/feature/throwFeatures.ts", line: 160, column: 9 },
        ...AutoMovieMotionHumanThrowing.throwObject({
          swing: input.swing, approach: input.approach, recover: input.recover,
          ...(input.attitude === undefined ? {} : { attitude: input.attitude }),
          ...(style === "windmill" && stage.windmill ? { stride: stage.windmill.stride } : {}),
          aim: {
            type: "angle", elevation: input.angle,
            target: { type: "world", transform: { position: MARK, rotation: AutoMovieGeometryQuaternion.identity() } },
            tolerance: 0,
          },
          side: "right",
          prop: THROW_CASE_BALL.id,
        }),
      });
    },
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
function paired(stage?: catchFeatures.IStage): IMotionFeatureCase {
  const received = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "b",
    event,
    action: "catchObject",
  });
  return {
    name: "throw-catch-paired",
    location: { file: "packages/motions/src/executable/cases/feature/throwFeatures.ts", line: 212, column: 5 },
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 2.5 }, yaw: 180 },
    ],
    props: [THROW_CASE_BALL],
    solids: { ball: [THROW_CASE_SPHERE] },
    get composition() {
      if (!stage) throw new MissingMotionFeatureInput("Missing chest pass timing, pose, palm marks and catch give duration.");
      return [
        AutoMovieMotionHumanChain.subject("a")
          .play({
            id: "chestPass",
            location: { file: "packages/motions/src/executable/cases/feature/throwFeatures.ts", line: 225, column: 13 },
            ...AutoMovieMotionHumanCourt.chestPass({ ...stage.pass, prop: THROW_CASE_BALL.id, at: CATCH, flightDuration: FLIGHT }),
          }),
        AutoMovieMotionHumanChain.subject("b").play({
            id: "catchObject",
            location: { file: "packages/motions/src/executable/cases/feature/throwFeatures.ts", line: 230, column: 13 },
            ...AutoMovieMotionHumanThrowing.catchObject({ partner: { performer: "a", action: "chestPass" }, ball: THROW_CASE_BALL.id, intercept: FLIGHT, give: stage.give }),
          }),
      ];
    },
    promises: [
      {
        type: "order",
        instants: [
          { type: "event", subject: "a", event: "release", action: "chestPass" },
          received("contact"),
          received("secured"),
          received("held"),
        ],
      },
      {
        type: "custody",
        subject: "b",
        prop: THROW_CASE_BALL.id,
        during: { type: "at", instants: [received("held")] },
      },
      ...(["leftHand", "rightHand"] as const).map(
        (part) =>
          ({
            type: "contact",
            subject: "b",
            part,
            with: THROW_CASE_BALL.id,
            open: true,
            during: { type: "at", instants: [received("secured"), received("held")] },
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
  "overarm" | "underarm" | "toss",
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
const RELEASE: IAutoMovieVector3 = { x: -0.22, y: 1.35, z: 0.38 };

/** Where the partner's chest pass is aimed: chest height before the receiver. */
const CATCH: IAutoMovieVector3 = { x: 0, y: 1.2, z: 2.2 };

/** The pass's flight, seconds, which is also when the receiver meets it. */
const FLIGHT: number = 0.42;
