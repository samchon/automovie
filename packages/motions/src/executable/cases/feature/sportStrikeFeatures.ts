import { AutoMovieArchetypeRacket } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  AutoMovieMotionHumanRacketStroke,
  IAutoMovieVector3,
} from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSport } from "../../../templates/activity/sport/AutoMovieMotionHumanSport";
import { ballStrikeCases } from "../ballStrikeCases";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * A header and a forehand leave a still ball where it is until the stroke and
 * send it away afterwards; every court stroke from quiet standing swings the
 * racket hand through its contact and ends standing.
 */
export function sportStrikeFeatures(stage: ISportStrikeStage = {}): readonly IMotionFeatureCase[] {
  return [header(stage), forehand(stage), ...STROKES.flatMap((kind) => [stroke(kind, "right"), stroke(kind, "left")])];
}

type ISportStrikeStage = Pick<ballStrikeCases.IStage, "football" | "tennis" | "racket" | "forehand">;

/** Resolve equipment once, only when this feature is selected for playback. */
function blocking(action: "header" | "forehand", input: ISportStrikeStage) {
  let result: ReturnType<typeof ballStrikeCases.stage> | undefined;
  function resolve() {
    if (result !== undefined) return result;
    const compiler = new AutoMovieCompiler();
    try {
      result = ballStrikeCases.stage(compiler, "m-average", "sport-" + action, action, input);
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
    location: here(),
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
    location: here(),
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

/** A court stroke from quiet standing, with the racket of its sport held from the first second. */
function stroke(kind: AutoMovieMotionHumanRacketStroke, hand: AutoMovieHumanSide): IMotionFeatureCase {
  const on = (event: string) => at("racket", event);
  const span = (from: string, to: string): IMotionFeatureCase.Span => ({ type: "between", from: on(from), to: on(to) });
  const face: IMotionFeaturePoint = { type: "site", prop: "racket", site: "face" };
  const grip: IMotionFeaturePoint = { type: "site", prop: "racket", site: "grip" };
  const near = (share: number, from: string, to: string): IMotionFeatureCase.IShare =>
    ({ type: "share", from: on(from), to: on(to), share });
  const { sport, shows } = SEEN[kind];
  return {
    name: `sport-racket-${kind}${hand === "right" ? "" : "-left"}`,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    props: [socialActCase.inHand("racket", AutoMovieArchetypeRacket.create({
      ...RACKETS[sport], location: here(), id: "racket", kind: sport,
    }, 1), hand, "grip")],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "racket",
      location: here(),
      ...AutoMovieMotionHumanSport.racket({ kind, hand, implement: "racket" }),
    }),
    promises: [
      { type: "order", instants: ["ready", "strokeStart", "stroke", "strokeEnd", "relax"].map(on) },
      { type: "meet", a: { type: "socket", socket: sided("grip", hand) }, b: grip, during: span("start", "end") },
      // The racket goes ahead through the ball, and faster there than on its way out of the back.
      {
        type: "travel", point: face, from: near(0.85, "strokeStart", "stroke"), to: near(0.15, "stroke", "strokeEnd"),
        along: AHEAD, minimum: 0.15,
      },
      ...shows(hand, on("stroke"), { on, face, grip }),
      { type: "end", base: "standing" },
    ],
  };
}

/** An authored racket of each sport, where its model leaves a measure to the author. Metres and kilograms. */
const RACKETS: Readonly<Record<
  AutoMovieArchetypeRacket.Kind, Omit<AutoMovieArchetypeRacket.IParams, "location" | "id" | "kind">
>> = {
  tennis: { thickness: 0.024, handleLength: 0.185, neckRadius: 0.009, rimWidth: 0.011 },
  badminton: { thickness: 0.01, handleLength: 0.18 },
  squash: {
    length: 0.685, headWidth: 0.2, headLength: 0.3, handleLength: 0.19, gripDiameter: 0.032, thickness: 0.02, mass: 0.15,
  },
  tableTennis: { thickness: 0.01, handleLength: 0.1, mass: 0.17 },
  padel: { headWidth: 0.255, headLength: 0.27, handleLength: 0.13, gripDiameter: 0.034, thickness: 0.036 },
};

interface ISeen {
  /** The racket of the sport. */
  sport: AutoMovieArchetypeRacket.Kind;

  /** What makes the stroke the one its name says, at the ball and around it. */
  shows(
    hand: AutoMovieHumanSide, ball: IMotionFeatureCase.Instant,
    points: { on: (event: string) => IMotionFeatureCase.Instant; face: IMotionFeaturePoint; grip: IMotionFeaturePoint },
  ): readonly IMotionFeaturePromise[];
}

/** One point lies past another along a direction at one instant. */
function past(
  point: IMotionFeaturePoint, of: IMotionFeaturePoint, along: IAutoMovieVector3, instant: IMotionFeatureCase.Instant,
  minimum: number, maximum?: number,
): IMotionFeaturePromise {
  return {
    type: "past", point, of, along, during: { type: "at", instants: [instant] }, minimum,
    ...(maximum === undefined ? {} : { maximum }),
  };
}

function spot(region: AutoMovieHumanoidRegion): IMotionFeaturePoint {
  return { type: "region", region };
}

/** Outward on the racket's side. */
function outward(hand: AutoMovieHumanSide): IAutoMovieVector3 {
  return { x: hand === "left" ? 1 : -1, y: 0, z: 0 };
}

/** Out of a racket that hangs behind the back to a straight arm over the head. */
const overhead: ISeen["shows"] = (hand, ball, { on, face, grip }) => [
  past(face, grip, DOWN, on("strokeStart"), 0.2), past(spot("upperBack"), face, AHEAD, on("strokeStart"), 0),
  past(grip, spot("crown"), UP, ball, 0.1), past(face, grip, UP, ball, 0.3),
  { type: "bend", bone: `${hand}LowerArm`, axis: "flexion", during: { type: "at", instants: [ball] }, minimum: -5, maximum: 45 },
  // The follow-through crosses the body and ends low.
  past(spot("sternum"), grip, outward(hand), on("strokeEnd"), 0.1), past(spot("sternum"), grip, UP, on("strokeEnd"), 0.1),
];

/** Beside the body on the racket's own side, from low to a finish above the ball. */
const beside: ISeen["shows"] = (hand, ball, { on, face, grip }) => [
  past(face, spot(sided("hip", hand)), outward(hand), ball, 0.4), past(face, spot(sided("hip", hand)), AHEAD, ball, 0.1),
  past(face, spot("sternum"), UP, ball, -0.9, 0),
  { type: "travel", point: face, measure: "height", from: ball, to: on("strokeEnd"), minimum: 0.3 },
  past(spot("sternum"), grip, outward(hand), on("strokeEnd"), -0.1),
];

const SEEN: Readonly<Record<AutoMovieMotionHumanRacketStroke, ISeen>> = {
  tennisServe: { sport: "tennis", shows: overhead },
  badmintonClear: { sport: "badminton", shows: overhead },
  tennisForehand: {
    sport: "tennis",
    shows: (hand, ball, points) => [
      ...beside(hand, ball, points),
      { type: "travel", point: points.face, measure: "height", from: points.on("strokeStart"), to: ball, minimum: 0 },
      ...stepped(AutoMovieMotionHumanSide.other(hand), hand, ball, 0.2),
    ],
  },
  tennisBackhand: {
    sport: "tennis",
    shows: (hand, ball, { on, face }) => [
      // Met on the other side of the body, and finished on the racket's own.
      past(spot("sternum"), face, outward(hand), ball, 0.3), past(face, spot("sternum"), AHEAD, ball, 0.2),
      past(face, spot("sternum"), outward(hand), on("strokeEnd"), 0.2),
      // The back of the hand leads.
      past(spot(sided("handBack", hand)), spot(sided("palm", hand)), AHEAD, ball, 0.01),
      ...stepped(hand, AutoMovieMotionHumanSide.other(hand), ball, 0.2),
    ],
  },
  tennisVolley: {
    sport: "tennis",
    shows: (hand, ball, { on, face, grip }) => [
      past(face, grip, UP, ball, 0.1), past(face, spot("sternum"), AHEAD, ball, 0.3),
      // A block: the hand goes hardly farther than half an arm from back to finish.
      { type: "travel", point: grip, from: on("strokeStart"), to: on("strokeEnd"), minimum: 0.1, maximum: 0.5 },
      ...stepped(AutoMovieMotionHumanSide.other(hand), hand, ball, 0.2),
    ],
  },
  badmintonLunge: {
    sport: "badminton",
    shows: (hand, ball, { on, face, grip }) => [
      ...stepped(hand, AutoMovieMotionHumanSide.other(hand), ball, 0.6),
      { type: "bend", bone: `${hand}LowerLeg`, axis: "flexion", during: { type: "at", instants: [ball] }, minimum: 65, maximum: 105 },
      { type: "travel", measure: "height", point: { type: "joint", bone: "hips" }, from: on("start"), to: ball, maximum: -0.2 },
      // Reached out in front, the shuttle lifted from below.
      past(face, spot(sided("knee", hand)), AHEAD, ball, 0.2), past(face, grip, AHEAD, ball, 0.2),
      { type: "travel", point: face, measure: "height", from: on("strokeStart"), to: on("strokeEnd"), minimum: 0.1 },
    ],
  },
  tableTennisTopspin: {
    sport: "tableTennis",
    shows: (_, ball, { on, face, grip }) => [
      // Steeply up: over the ball the bat rises at least as far as half its way ahead.
      { type: "travel", point: grip, measure: "height", from: on("strokeStart"), to: ball, minimum: 0.15 },
      { type: "travel", point: grip, measure: "height", from: ball, to: on("strokeEnd"), minimum: 0.2 },
      past(face, spot("sternum"), UP, ball, -0.6, 0), past(face, spot("forehead"), UP, on("strokeEnd"), -0.4),
      ...(["left", "right"] as const).map((side): IMotionFeaturePromise => ({
        type: "bend", bone: `${side}LowerLeg`, axis: "flexion", during: { type: "at", instants: [ball] }, minimum: 25, maximum: 70,
      })),
    ],
  },
  squashDrive: {
    sport: "squash",
    shows: (hand, ball, points) => [
      ...beside(hand, ball, points),
      // Down from above the ball, which is met at the height of the knee.
      past(points.face, spot(sided("knee", AutoMovieMotionHumanSide.other(hand))), UP, ball, -0.25, 0.25),
      { type: "travel", point: points.face, measure: "height", from: points.on("strokeStart"), to: ball, maximum: -0.3 },
      ...stepped(AutoMovieMotionHumanSide.other(hand), hand, ball, 0.4),
    ],
  },
  padelGlassReturn: {
    sport: "padel",
    shows: (hand, ball, points) => [
      ...beside(hand, ball, points),
      past(points.face, spot("lowerBack"), UP, ball, -0.7, 0),
      ...stepped(AutoMovieMotionHumanSide.other(hand), hand, ball, 0.2),
    ],
  },
};

/** One foot stands ahead of the other as the ball is met, both planted. */
function stepped(
  lead: AutoMovieHumanSide, rear: AutoMovieHumanSide, ball: IMotionFeatureCase.Instant, minimum: number,
): readonly IMotionFeaturePromise[] {
  return [
    past({ type: "socket", socket: sided("sole", lead) }, { type: "socket", socket: sided("sole", rear) }, AHEAD, ball, minimum),
    ...([lead, rear] as const).map((side): IMotionFeaturePromise => ({
      type: "contact", part: `${side}Foot`, kind: "plant", open: true, during: { type: "at", instants: [ball] },
    })),
  ];
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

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
