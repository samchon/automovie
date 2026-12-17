import { AutoMovieCoreKeyframeSearch } from "@automovie/core";
import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { IHumanObjectWriter } from "./IHumanObjectWriter";

/** Prepare the latest begun writer of each degree, in first-writer order. */
export function prepareSettledHumanObjectTravel(
  ordered: readonly IHumanObjectWriter[],
): IAutoMovieMotionHumanPerformanceState.IPropState["travel"] {
  if (ordered.length === 0) return (): undefined => undefined;
  const histories: IHumanObjectWriter[][] = [];
  for (const writer of ordered) {
    const same: IHumanObjectWriter[] | undefined = histories.find(
      (history: readonly IHumanObjectWriter[]): boolean =>
        history[0]!.leader === writer.leader,
    );
    if (same === undefined) histories.push([writer]);
    else same.push(writer);
  }
  const read: readonly ((t: number) => IHumanObjectWriter | undefined)[] = histories.map(
    (
      history: readonly IHumanObjectWriter[],
    ): ((
      t: number,
    ) => IHumanObjectWriter | undefined) => {
      const after: (t: number) => number =
        AutoMovieCoreKeyframeSearch.prepareFirstAfter(
          history.length,
          (i: number): number => history[i]!.start,
        );
      return (t: number): IHumanObjectWriter | undefined => history[after(t) - 1];
    },
  );
  return (t: number): Record<string, number> => {
    const out: Record<string, number> = {};
    for (const latest of read) {
      const writer: IHumanObjectWriter | undefined = latest(t);
      if (writer === undefined) break;
      out[writer.articulation] = writer.travel(Math.min(t, writer.end));
    }
    return out;
  };
}
