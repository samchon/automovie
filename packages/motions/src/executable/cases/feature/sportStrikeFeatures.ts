import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieMotionHumanRacketStroke,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSport } from "../../../templates/activity/sport/AutoMovieMotionHumanSport";
import { type IBallStrikeStage, stageBallStrike } from "../ballStrikeCases";
import { MissingMotionFeatureInput } from "./MissingMotionFeatureInput";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A header and a forehand leave a still ball where it is until the stroke and
 * send it away afterwards; every court stroke from quiet standing swings the
 * racket hand through its contact and ends standing.
 */
export function sportStrikeFeatures(stage: ISportStrikeStage = {}): readonly IMotionFeatureCase[] {
  return [header(stage), forehand(stage), ...STROKES.map((kind) => stroke(kind, stage.swings?.[kind]))];
}

interface ISportStrikeStage extends Pick<IBallStrikeStage, "football" | "tennis" | "racket" | "forehand"> {
  swings?: Partial<Record<AutoMovieMotionHumanRacketStroke, Swing>>;
}

type Swing = Omit<AutoMovieMotionHumanSport.IRacketStroke, "kind" | "hand" | "implement">;

/** Resolve equipment once, only when this feature is selected for playback. */
function blocking(action: "header" | "forehand", input: ISportStrikeStage) {
  let result: ReturnType<typeof stageBallStrike> | undefined;
  function resolve() {
    if (result !== undefined) return result;
    const compiler = new AutoMovieCompiler();
    try {
      result = stageBallStrike(compiler, "m-average", "sport-" + action, action, input);
      return result;
    } finally {
      compiler.close();
    }
  }
  return resolve;
}

/** A ball hung a quarter metre before the head is headed away. */
function header(stage: ISportStrikeStage): IMotionFeatureCase {
  const resolve = blocking("header", stage);
  return {
    name: "sport-header",
    location: { file: "packages/motions/src/executable/cases/feature/sportStrikeFeatures.ts", line: 48, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get props() { return resolve().stage.props; },
    get solids() { return { ball: resolve().ball.shapes }; },
    get composition() { return resolve().stage.composition; },
    promises: [
      {
        type: "order",
        instants: [at("header", "ready"), at("header", "stroke"), at("header", "relax")],
      },
      ...struck("header"),
      { type: "end", base: "standing" },
    ],
  };
}

/** A forehand with a racket taken up first returns a still tennis ball. */
function forehand(stage: ISportStrikeStage): IMotionFeatureCase {
  const resolve = blocking("forehand", stage);
  return {
    name: "sport-forehand",
    location: { file: "packages/motions/src/executable/cases/feature/sportStrikeFeatures.ts", line: 69, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get props() { return resolve().stage.props; },
    get solids() { return { ball: resolve().ball.shapes }; },
    get composition() { return resolve().stage.composition; },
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
      ...struck("forehand"),
    ],
  };
}

/** A court stroke from quiet standing. */
function stroke(kind: AutoMovieMotionHumanRacketStroke, swing: Swing | undefined): IMotionFeatureCase {
  return {
    name: `sport-racket-${kind}`,
    location: { file: "packages/motions/src/executable/cases/feature/sportStrikeFeatures.ts", line: 94, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get composition() {
      if (!swing) throw new MissingMotionFeatureInput(`${kind} needs authored stance, phases and swing marks.`);
      return AutoMovieMotionHumanChain.subject("a").play({
        id: "racket",
        location: { file: "packages/motions/src/executable/cases/feature/sportStrikeFeatures.ts", line: 100, column: 9 },
        ...AutoMovieMotionHumanSport.racket({ ...swing, kind, hand: "right" }),
      });
    },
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
  action: string,
): IMotionFeatureCase["promises"] {
  const site = { type: "site" as const, prop: "ball", site: "grip" };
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
