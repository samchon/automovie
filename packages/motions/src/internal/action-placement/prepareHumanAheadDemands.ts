import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPlaying,
} from "@automovie/interface";

import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { readHumanPlaying } from "../instrument-performance/readHumanPlaying";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import {
  findHumanPerson,
} from "./index";

/**
 * What the performer's next action on a prop demands of the grasp taken
 * before it. Choose the first later playing that names the prop, including a
 * playing with no demand, which ends the lookahead. The selected playing
 * prepares its goal before the candidate grasp search. A demand that names no
 * hand is the performer's dominant hand's.
 */
export function prepareHumanAheadDemands(
  self: IHumanPerformanceState,
  context: Pick<
    IAutoMovieMotionHumanActionContext,
    "subject" | "body" | "prop" | "offset" | "dominance"
  >,
  ordinal: number,
  onPrepare?: () => void,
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
        if (AutoMovieMotionHumanDominance.hand(context, demand.side) === side) {
          // The intent list is fixed before placement. Only invoking a goal
          // can observe settlement, even when it returns no candidate reader.
          onPrepare?.();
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
