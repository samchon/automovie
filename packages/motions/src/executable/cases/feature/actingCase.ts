import { AutoMovieArchetypeSeat } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieFacialControlChannel,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionSpeechLine,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

const FILE = "packages/motions/src/executable/cases/feature/actingCase.ts";

/** A play of one standing performer, overlaid on a stand with planted feet. */
export function actingCase(
  name: string,
  play: IAutoMovieMotionHumanPlay,
  promises: readonly IMotionFeaturePromise[],
  layers?: IMotionFeatureCase.IPerformer["layers"],
): IMotionFeatureCase {
  return {
    name,
    location: { file: FILE, line: 23, column: 5 },
    performers: [{ subject: "a", body: "m-average", ...(layers === undefined ? {} : { layers }) }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "stand",
      location: { file: FILE, line: 27, column: 7 },
      ...AutoMovieMotionHumanEveryday.stand({ hold: 30 }),
    }).over({ id: "act", location: { file: FILE, line: 29, column: 25 }, ...play }),
    promises,
  };
}

/** A play of one performer who sat down on a dining chair before it. */
export function actingSeatedCase(
  name: string,
  play: IAutoMovieMotionHumanPlay,
  promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return {
    name,
    location: { file: FILE, line: 42, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    props: [AutoMovieMotionHumanObject.prop({
      id: "chair",
      location: { file: FILE, line: 45, column: 12 },
      subject: AutoMovieArchetypeSeat.create(
        { location: { file: FILE, line: 49, column: 9 }, kind: "dining", mass: 5 }, 1,
      ),
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      fixed: true,
    })],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "sit",
      location: { file: FILE, line: 54, column: 67 },
      ...AutoMovieMotionHumanEveryday.sit({
        descent: 0.4, forward: 0.3, settle: 0.4, hold: 0.3, seat: { carrier: "chair", point: "seat" },
      }),
    }).play({ id: "act", location: { file: FILE, line: 60, column: 13 }, ...play }),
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

/** The metres between two places on the performer lie within a range. */
export function actingApart(
  a: AutoMovieHumanoidRegion,
  b: AutoMovieHumanoidRegion,
  during: IMotionFeatureCase.Span,
  range: IMotionFeaturePromise.IRange,
): IMotionFeaturePromise {
  return { type: "apart", a: { type: "region", region: a }, b: { type: "region", region: b }, during, ...range };
}

/** One place on the performer lies past another toward the left, up or ahead by at least these metres. */
export function actingPast(
  point: AutoMovieHumanoidRegion,
  way: keyof typeof WAYS,
  of: AutoMovieHumanoidRegion,
  during: IMotionFeatureCase.Span,
  minimum: number = 0,
): IMotionFeaturePromise {
  return {
    type: "past", point: { type: "region", region: point }, of: { type: "region", region: of },
    along: WAYS[way], during, minimum,
  };
}

/** The directions of a performer who faces +Z. */
const WAYS = {
  left: { x: 1, y: 0, z: 0 }, right: { x: -1, y: 0, z: 0 }, above: { x: 0, y: 1, z: 0 },
  below: { x: 0, y: -1, z: 0 }, ahead: { x: 0, y: 0, z: 1 }, behind: { x: 0, y: 0, z: -1 },
} as const;

/** A place on the performer rises between two instants by metres within a range; it falls below 0. */
export function actingRises(
  region: AutoMovieHumanoidRegion,
  from: string,
  to: string,
  range: IMotionFeaturePromise.IRange,
): IMotionFeaturePromise {
  return {
    type: "travel", measure: "height", point: { type: "region", region },
    from: actingEvent(from), to: actingEvent(to), ...range,
  };
}

/** A place on the performer moves between two instants by metres within a range. */
export function actingMoves(
  region: AutoMovieHumanoidRegion,
  from: string,
  to: string,
  range: IMotionFeaturePromise.IRange,
): IMotionFeaturePromise {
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
