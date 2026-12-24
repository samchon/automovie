import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieFacialControlChannel,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionSpeechLine,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { satDown } from "../internal/satDown";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";


/** A play of one standing performer, overlaid on a stand with planted feet. */
export function actingCase(
  name: string,
  play: IAutoMovieMotionHumanPlay,
  promises: readonly IMotionFeaturePromise[],
  layers?: IMotionFeatureCase.IPerformer["layers"],
): IMotionFeatureCase {
  return {
    name,
    location: here(),
    performers: [{ subject: "a", body: "m-average", ...(layers === undefined ? {} : { layers }) }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "stand",
      location: here(),
      ...AutoMovieMotionHumanEveryday.stand({ hold: 30 }),
    }).over({ id: "act", location: here(), ...play }),
    promises,
  };
}

/** A play of one performer who sat down before it on a dining chair that fits them, with `more` props beside the chair and what they do `before` it. */
export function actingSeatedCase(
  name: string,
  play: IAutoMovieMotionHumanPlay,
  promises: readonly IMotionFeaturePromise[],
  more: readonly IAutoMovieMotionPerformance.IProp[] = [],
  before: readonly IAutoMovieMotionHumanPlay[] = [],
): IMotionFeatureCase {
  return {
    name,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    fitted: (body) => {
      const { chain, props } = satDown(body);
      const ready = before.reduce((track, previous, i) => track.play({ id: `before${i + 1}`, location: here(), ...previous }), chain);
      return { props: [...props, ...more], composition: ready.play({ id: "act", location: here(), ...play }) };
    },
    promises,
  };
}

/** A short greeting whose mouth opens wide in the middle. */
export const ACTING_LINE: IAutoMovieMotionSpeechLine = {
  line: "greeting",
  fps: 30,
  ranges: [
    { startFrame: 0, endFrame: 8, viseme: "sil" },
    { startFrame: 8, endFrame: 30, viseme: "aa" },
    { startFrame: 30, endFrame: 45, viseme: "sil" },
  ],
  words: [{ text: "hello", startFrame: 8, endFrame: 30, stress: { frame: 14, strength: 0.8 } }],
  phrases: [],
};

/** An instant of the play of {@link actingCase}. */
export function actingEvent(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", action: "act", event };
}

/** The instants of the play come in this order, and its end after them. */
export function actingOrder(...events: readonly string[]): IMotionFeaturePromise {
  return { type: "order", instants: [...events, "end"].map(actingEvent) };
}

/** From one instant of the play through another. */
export function actingDuring(from: string, to: string): IMotionFeatureCase.IBetween {
  return { type: "between", from: actingEvent(from), to: actingEvent(to) };
}

/** At single instants of the play. */
export function actingAt(...events: readonly string[]): IMotionFeatureCase.IAt {
  return { type: "at", instants: events.map(actingEvent) };
}

/** Two places on the performer's skin touch, to the compiler's own tolerance. */
export function actingMeets(
  a: AutoMovieHumanoidRegion,
  b: AutoMovieHumanoidRegion,
  during: IMotionFeatureCase.Span,
): IMotionFeaturePromise {
  return { type: "meet", a: { type: "region", region: a }, b: { type: "region", region: b }, during };
}

/** The distance between two places on the performer lies within a range. */
export function actingApart(
  a: AutoMovieHumanoidRegion,
  b: AutoMovieHumanoidRegion,
  during: IMotionFeatureCase.Span,
  range: IMotionFeaturePromise.IBodyRange,
): IMotionFeaturePromise {
  return { type: "apart", a: { type: "region", region: a }, b: { type: "region", region: b }, during, ...range };
}

/**
 * One place on the performer lies past another toward the left, up or ahead, by at least
 * these metres or by a range.
 */
export function actingPast(
  point: AutoMovieHumanoidRegion,
  way: keyof typeof WAYS,
  of: AutoMovieHumanoidRegion,
  during: IMotionFeatureCase.Span,
  range: number | IMotionFeaturePromise.IBodyRange = 0,
): IMotionFeaturePromise.IPast {
  return {
    type: "past", point: { type: "region", region: point }, of: { type: "region", region: of },
    along: WAYS[way], during, ...(typeof range === "number" ? { minimum: range } : range),
  };
}

/** The directions of a performer who faces +Z. */
const WAYS = {
  left: { x: 1, y: 0, z: 0 }, right: { x: -1, y: 0, z: 0 }, above: { x: 0, y: 1, z: 0 },
  below: { x: 0, y: -1, z: 0 }, ahead: { x: 0, y: 0, z: 1 }, behind: { x: 0, y: 0, z: -1 },
} as const;

/** A place on the performer rises between two instants by a height within a range; it falls below 0. */
export function actingRises(
  region: AutoMovieHumanoidRegion,
  from: string,
  to: string,
  range: IMotionFeaturePromise.IBodyRange,
): IMotionFeaturePromise.ITravel {
  return {
    type: "travel", measure: "height", point: { type: "region", region },
    from: actingEvent(from), to: actingEvent(to), ...range,
  };
}

/** A place on the performer moves between two instants by a distance within a range. */
export function actingMoves(
  region: AutoMovieHumanoidRegion,
  from: string,
  to: string,
  range: IMotionFeaturePromise.IBodyRange,
): IMotionFeaturePromise.ITravel {
  return {
    type: "travel", point: { type: "region", region },
    from: actingEvent(from), to: actingEvent(to), ...range,
  };
}

/**
 * A point goes to and fro: between two turns of a stroke it comes back by at least these
 * metres and goes out again by as many.
 *
 * @param turns The instants the point is farthest out, in order.
 */
export function actingReturns(
  point: IMotionFeaturePoint,
  turns: readonly string[],
  along: IAutoMovieVector3,
  minimum: number,
): readonly IMotionFeaturePromise[] {
  return turns.slice(1).flatMap((turn, i): readonly IMotionFeaturePromise[] => {
    const from = actingEvent(turns[i]!);
    const to = actingEvent(turn);
    const back: IMotionFeatureCase.IShare = { type: "share", from, to, share: 0.5 };
    return [
      { type: "travel", point, from, to: back, along, maximum: -minimum },
      { type: "travel", point, from: back, to, along, minimum },
    ];
  });
}

/** A joint has turned from where it was at one instant by these degrees at another. */
export function actingBends(
  bone: AutoMovieHumanoidBone,
  axis: IMotionFeaturePromise.IBend["axis"],
  event: string,
  degrees: number,
  since: string = "start",
): IMotionFeaturePromise {
  const slack: number = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE;
  return {
    type: "bend", bone, axis, since: actingEvent(since), during: actingAt(event),
    minimum: degrees - slack, maximum: degrees + slack,
  };
}

/** A facial channel has at least this weight at an instant. */
export function actingShows(
  channel: AutoMovieFacialControlChannel,
  event: string,
  minimum: number,
): IMotionFeaturePromise {
  return {
    type: "show",
    channel,
    minimum,
    during: { type: "at", instants: [actingEvent(event)] },
  };
}

/** The play leaves a facial channel alone at an instant. */
export function actingSpares(
  channel: AutoMovieFacialControlChannel,
  event: string,
): IMotionFeaturePromise {
  return {
    type: "show",
    channel,
    maximum: 0,
    untouched: true,
    during: { type: "at", instants: [actingEvent(event)] },
  };
}

/** A facial channel the play moves is at rest at an instant. */
export function actingRests(
  channel: AutoMovieFacialControlChannel,
  event: string,
): IMotionFeaturePromise {
  return {
    type: "show",
    channel,
    maximum: 0,
    during: { type: "at", instants: [actingEvent(event)] },
  };
}
