import type { IAutoMovieSolidCycle } from "@automovie/interface";

import { AutoMovieEngineSolidCycle } from "../../geometry/AutoMovieEngineSolidCycle";
import type { IConstructionSplitBoundary } from "./IConstructionSplitBoundary";
import { mapNeighbourPhase } from "./mapNeighbourPhase";

/** Map a band's start back to the parent cut or to the adjacent band's seam. */
export function readSplitBandCycle(
  cycle: IAutoMovieSolidCycle.ICycle,
  host: number,
  cut: IConstructionSplitBoundary,
): IAutoMovieSolidCycle.ICycle {
  return {
    ...cycle,
    exact: {
      count: cycle.chart.length,
      across: (
        u: number,
        v: number,
        p: IAutoMovieSolidCycle.IFoot = AutoMovieEngineSolidCycle.foot(
          cycle,
          u,
          v,
          2 * Math.PI,
        ),
        n: IAutoMovieSolidCycle.INeighbour = cycle.neighbours[p.segment]!,
      ): [number, number] => {
        const phase: number = mapNeighbourPhase(n, p.share);
        return [n.face === host ? cut.at(phase) : 0, phase];
      },
    },
  };
}
