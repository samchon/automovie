import type { IAutoMovieClip } from "@automovie/interface";

import type { ICutBoundaryDemand } from "./ICutBoundaryDemand";
import type { ICutBoundaryPlan } from "./ICutBoundaryPlan";
import type { ICutBoundaryRead } from "./ICutBoundaryRead";

export function planCutBoundaryReads(
  demands: readonly ICutBoundaryDemand[],
): ICutBoundaryPlan {
  const sources: (readonly IAutoMovieClip[])[] = [];
  const reads: ICutBoundaryRead[] = [];
  function readOf(
    clips: readonly IAutoMovieClip[],
    time: number,
    outgoing: boolean,
  ): number {
    let source: number = sources.indexOf(clips);
    if (source === -1) source = sources.push(clips) - 1;
    const index: number = reads.findIndex(
      (read: ICutBoundaryRead): boolean =>
        read.source === source &&
        read.time === time &&
        read.outgoing === outgoing,
    );
    return index === -1 ? reads.push({ source, time, outgoing }) - 1 : index;
  }
  const left: number[] = [];
  const right: number[] = [];
  for (const demand of demands) {
    left.push(readOf(demand.outgoing, demand.end, true));
    right.push(readOf(demand.incoming, demand.start, false));
  }
  return { sources, reads, left, right };
}
