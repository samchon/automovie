import type { IAutoMovieSolidCycle } from "@automovie/interface";

import type { IConstructionSplitBoundary } from "./IConstructionSplitBoundary";
import { mapNeighbourPhase } from "./mapNeighbourPhase";

/** Keep and cross the new boundary at the query's native host phase. */
export function readSplitParentCycle(
  cycle: IAutoMovieSolidCycle.ICycle,
  cut: IConstructionSplitBoundary,
): IAutoMovieSolidCycle.ICycle {
  const turn: number = 2 * Math.PI;
  const phases: number[] = cycle.chart.map(
    (p: [number, number]): number => p[1],
  );
  const first: number = phases[0]!;
  const count: number = phases.length;

  /**
   * Locate the arc segment containing the phase, including the closing edge.
   */
  function foot(u: number, v: number): IAutoMovieSolidCycle.IFoot {
    const phase: number = v - turn * Math.floor((v - first) / turn);
    let lo: number = 0;
    let hi: number = count;
    while (hi - lo > 1) {
      const mid: number = Math.floor((lo + hi) / 2);
      if (phase < phases[mid]!) hi = mid;
      else lo = mid;
    }
    const a: number = phases[lo]!;
    const b: number = phases[hi] ?? first + turn;
    return {
      segment: lo,
      share: Math.max(0, Math.min(1, (phase - a) / (b - a))),
      distance: Math.abs(u - cut.at(v)),
    };
  }
  return {
    ...cycle,
    along: cut.at,
    exact: {
      count,
      kept: (u: number, v: number): boolean => cut.out * (u - cut.at(v)) <= 0,
      foot,
      across: (
        u: number,
        v: number,
        p: IAutoMovieSolidCycle.IFoot = foot(u, v),
        n: IAutoMovieSolidCycle.INeighbour = cycle.neighbours[p.segment]!,
      ): [number, number] => [0, mapNeighbourPhase(n, p.share)],
    },
  };
}
