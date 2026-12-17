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
): NonNullable<IAutoMovieMotionHumanActionContext["prepareDemands"]> & {
  presentation: NonNullable<IAutoMovieMotionHumanActionContext["presentation"]>;
} {
  const intents = findHumanPerson(self, context.subject)?.intended ?? [];
  // The first use is fixed by the chain. Both hand queries and the
  // presentation consume the same use, never a later compatible one.
  let uses: Map<string, IAutoMovieMotionHumanPlaying | undefined> | undefined;
  function first(prop: string): IAutoMovieMotionHumanPlaying | undefined {
    if (uses?.has(prop)) return uses.get(prop);
    uses ??= new Map();
    for (let i: number = ordinal + 1; i < intents.length; ++i) {
      const playing: IAutoMovieMotionHumanPlaying = readHumanPlaying(
        intents[i]!,
      );
      if (
        playing.presentation?.prop === prop ||
        playing.demands?.some((demand) => demand.prop === prop) ||
        Object.values(playing.params).includes(prop)
      ) {
        uses.set(prop, playing);
        return playing;
      }
    }
    uses.set(prop, undefined);
    return undefined;
  }
  const prepare: NonNullable<IAutoMovieMotionHumanActionContext["prepareDemands"]> =
    (prop, side) => {
      const readers: IAutoMovieMotionHumanActionContext.Demands[] = [];
      for (const demand of first(prop)?.demands ?? [])
        if (
          demand.prop === prop &&
          AutoMovieMotionHumanDominance.hand(context, demand.side) === side
        ) {
          onPrepare?.();
          const read = demand.prepare(context);
          if (read !== undefined) readers.push(read);
        }
      return readers.length === 0
        ? undefined
        : (grip) => readers.flatMap((read) => read(grip));
    };
  function presentation(
    prop: string,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanPlaying.IPresentation | undefined {
    const value = first(prop)?.presentation;
    return value?.prop === prop && AutoMovieMotionHumanDominance.hand(context, value.side) === side
      ? value
      : undefined;
  }
  return Object.assign(prepare, { presentation });
}
