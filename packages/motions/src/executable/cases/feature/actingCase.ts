import type {
  AutoMovieFacialControlChannel,
  IAutoMovieMotionHumanPlay,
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
): IMotionFeatureCase {
  return {
    name,
    location: { file: FILE, line: 21, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "stand",
      location: { file: FILE, line: 25, column: 7 },
      ...AutoMovieMotionHumanEveryday.stand({ hold: 30 }),
    }).over({ id: "act", location: { file: FILE, line: 27, column: 25 }, ...play }),
    promises,
  };
}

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

/** A facial channel is at rest at an instant. */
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
