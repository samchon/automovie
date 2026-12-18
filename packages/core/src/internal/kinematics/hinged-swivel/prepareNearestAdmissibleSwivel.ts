import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { nearestCycle } from "../../scalar-arithmetic/scalarArithmetic/nearestCycle";
import { shortestDegrees } from "../../scalar-arithmetic/scalarArithmetic/shortestDegrees";

export function prepareNearestAdmissibleSwivel(
  arcs: readonly IAutoMovieSwivelArcs.IArc[],
): (desired: number) => number | null {
  const middles: readonly number[] = arcs.map(
    (arc: IAutoMovieSwivelArcs.IArc): number => (arc.from + arc.to) / 2,
  );
  return (desired: number): number | null => {
    let best: number | null = null;
    let least: number = Infinity;
    for (let i: number = 0; i < arcs.length; ++i) {
      const arc: IAutoMovieSwivelArcs.IArc = arcs[i]!;
      // The desired swivel's alias nearest the arc's middle.
      const alias: number = nearestCycle(desired, middles[i]!, 360);
      if (arc.to - arc.from >= 360 || (alias >= arc.from && alias <= arc.to))
        return arc.to - arc.from >= 360 ? desired : alias;
      for (const end of [arc.from, arc.to]) {
        const away: number = Math.abs(shortestDegrees(end - desired));
        if (away < least) {
          least = away;
          best = end;
        }
      }
    }
    return best;
  };
}
