import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPlaying,
} from "@automovie/interface";

import {
  findHumanPerson,
} from "./index";
import { readHumanPlaying } from "../instrument-performance/readHumanPlaying";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/**
 * What the performer's next action on a prop demands of the grasp taken
 * before it. Choose the first later playing that names the prop, including a
 * playing with no demand, which ends the lookahead. The selected playing
 * prepares its goal before the candidate grasp search.
 */
export function prepareHumanAheadDemands(
  self: IHumanPerformanceState,
  context: Pick<
    IAutoMovieMotionHumanActionContext,
    "subject" | "body" | "prop" | "offset"
  >,
  ordinal: number,
): NonNullable<IAutoMovieMotionHumanActionContext["prepareDemands"]> {
  const intents = findHumanPerson(self, context.subject)?.intended ?? [];
  return (prop: string, side: AutoMovieHumanSide) => {
    for (let i: number = ordinal + 1; i < intents.length; ++i) {
      const playing: IAutoMovieMotionHumanPlaying = readHumanPlaying(
        intents[i]!,
      );
      const demands = (playing.demands ?? []).filter(
        (demand): boolean => demand.prop === prop,
      );
      if (demands.length === 0 && !Object.values(playing.params).includes(prop))
        continue;
      const readers: IAutoMovieMotionHumanActionContext.Demands[] = [];
      for (const demand of demands)
        if (demand.side === side) {
          const read = demand.prepare(context);
          if (read !== undefined) readers.push(read);
        }
      return readers.length === 0
        ? undefined
        : (grip) => readers.flatMap((read) => read(grip));
    }
    return undefined;
  };
}
