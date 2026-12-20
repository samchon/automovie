import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import { AutoMovieArchetypeRacket } from "@automovie/archetypes";

import type {
  AutoMovieMotionHumanRacketStroke,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSport } from "../../../templates/activity/sport/AutoMovieMotionHumanSport";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { requireValue } from "../capturePerformance";
import { FamilyCaseKit } from "../FamilyCaseKit";
import { ballStrikeCaseBall } from "../internal/ballStrikeCaseBall";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A header and a forehand leave a still ball where it is until the stroke and
 * send it away afterwards; every court stroke from quiet standing swings the
 * racket hand through its contact and ends standing.
 */
export function sportStrikeFeatures(): readonly IMotionFeatureCase[] {
  return [header(), forehand(), ...STROKES.map(stroke)];
}

/** A ball hung a quarter metre before the head is headed away. */
function header(): IMotionFeatureCase {
  const head: IAutoMovieVector3 =
    FamilyCaseKit.body("m-average").body.rest[AutoMovieGeometryBoneIndex.head]!;
  const { prop: ball, shapes } = requireValue(
    ballStrikeCaseBall(() => ({ x: head.x, y: head.y, z: head.z + 0.25 })),
  );
  return {
    name: "sport-header",
    location: { file: "packages/motions/src/executable/cases/feature/sportStrikeFeatures.ts", line: 37, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    props: [ball],
    solids: { [ball.id]: shapes },
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "header",
      location: { file: "packages/motions/src/executable/cases/feature/sportStrikeFeatures.ts", line: 43, column: 7 },
      ...AutoMovieMotionHumanSport.header({
        ball: ball.id,
        target: {
          kind: "point",
          frame: "world",
          at: { x: head.x, y: 0, z: head.z + 8 },
        },
        impact: 0.4,
        recovery: 0.5,
        speed: 8,
      }),
    }),
    promises: [
      {
        type: "order",
        instants: [at("header", "ready"), at("header", "stroke"), at("header", "relax")],
      },
      ...struck(ball, "header"),
      { type: "end", base: "standing" },
    ],
  };
}

/** A forehand with a racket taken up first returns a still tennis ball. */
function forehand(): IMotionFeatureCase {
  const { prop: ball, shapes } = requireValue(
    ballStrikeCaseBall(() => ({ x: -0.81, y: 1.28, z: 0.55 }), "tennis"),
  );
  const racket: IAutoMovieMotionPerformance.IProp = {
    id: "racket",
    location: { file: "packages/motions/src/executable/cases/feature/sportStrikeFeatures.ts", line: 74, column: 5 },
    subject: AutoMovieArchetypeRacket.create({
      id: "racket", kind: "tennis",
      location: { file: "packages/motions/src/executable/cases/feature/sportStrikeFeatures.ts", line: 77, column: 7 },
    }),
    frame: {
      position: { x: -0.36, y: 0.452, z: 0.19 },
      rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    },
    points: {},
  };
  return {
    name: "sport-forehand",
    location: { file: "packages/motions/src/executable/cases/feature/sportStrikeFeatures.ts", line: 87, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    props: [ball, racket],
    solids: { [ball.id]: shapes },
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        id: "stand",
        location: { file: "packages/motions/src/executable/cases/feature/sportStrikeFeatures.ts", line: 94, column: 9 },
        ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
      })
      .play({
        id: "pickUp",
        location: { file: "packages/motions/src/executable/cases/feature/sportStrikeFeatures.ts", line: 99, column: 9 },
        ...AutoMovieMotionHumanHandling.pickUp({
          prop: "racket",
          handle: "grip",
          lift: 0.11,
          use: { tip: "sweetSpot", line: "oblique" },
        }),
      })
      .play({
        id: "forehand",
        location: { file: "packages/motions/src/executable/cases/feature/sportStrikeFeatures.ts", line: 109, column: 9 },
        ...AutoMovieMotionHumanSport.forehand({
          tool: "racket",
          ball: ball.id,
          target: { kind: "point", frame: "world", at: { x: 0.8, y: 0, z: 5.6 } },
          impact: 0.55,
          recovery: 0.4,
          speed: 8.9,
        }),
      }),
    promises: [
      {
        type: "order",
        instants: [
          at("forehand", "ready"),
          at("forehand", "strokeStart"),
          at("forehand", "stroke"),
          at("forehand", "strokeEnd"),
          at("forehand", "relax"),
        ],
      },
      ...struck(ball, "forehand"),
    ],
  };
}

/** A court stroke from quiet standing. */
function stroke(kind: AutoMovieMotionHumanRacketStroke): IMotionFeatureCase {
  return {
    name: `sport-racket-${kind}`,
    location: { file: "packages/motions/src/executable/cases/feature/sportStrikeFeatures.ts", line: 139, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "racket",
      location: { file: "packages/motions/src/executable/cases/feature/sportStrikeFeatures.ts", line: 143, column: 7 },
      ...AutoMovieMotionHumanSport.racket({ kind }),
    }),
    promises: [
      {
        type: "order",
        instants: [
          at("racket", "ready"),
          at("racket", "strokeStart"),
          at("racket", "stroke"),
          at("racket", "strokeEnd"),
          at("racket", "relax"),
        ],
      },
      {
        type: "travel",
        point: { type: "joint", subject: "a", bone: "rightHand" },
        from: at("racket", "strokeStart"),
        to: at("racket", "stroke"),
        measure: "distance",
        minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      { type: "end", base: "standing" },
    ],
  };
}

/** The ball holds still until the contact and leaves along the floor after it. */
function struck(
  ball: IAutoMovieMotionPerformance.IProp,
  action: string,
): IMotionFeatureCase["promises"] {
  const site = { type: "site" as const, prop: ball.id, site: "grip" };
  return [
    {
      type: "travel",
      point: site,
      from: { type: "film", bound: "start" },
      to: at(action, "stroke"),
      measure: "distance",
      maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
    },
    {
      type: "travel",
      point: site,
      from: at(action, "stroke"),
      to: { type: "film", bound: "end" },
      measure: "floor",
      minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
    },
  ];
}

/** An event of the performer's action. */
function at(action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action };
}

/** The strokes of the public `AutoMovieMotionHumanRacketStroke`. */
const STROKES = [
  "tennisServe",
  "tennisForehand",
  "tennisBackhand",
  "tennisVolley",
  "badmintonLunge",
  "badmintonClear",
  "tableTennisTopspin",
  "squashDrive",
  "padelGlassReturn",
] as const satisfies readonly AutoMovieMotionHumanRacketStroke[];
