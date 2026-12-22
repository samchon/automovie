import type {
  AutoMovieFacialControlChannel,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionSpeechLine,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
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
