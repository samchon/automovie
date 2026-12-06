import type { IAutoMovieSolidCycle } from "@automovie/interface";

import type { IConstructionSplitRealizeChildRailPublication } from "./IConstructionSplitRealizeChildRailPublication";
import { constructionSplitRealizeEnds } from "./constructionSplitRealizeEnds";

/*
 * The band's end cycle over its own copy of the child-rail vertices: charted
 * at the band's length and the shared clock, each edge neighbouring the child
 * face from one child phase to the next, the last wrapping one turn in the
 * phases' own direction.
 */
export function bandRailCycle(
  child: IConstructionSplitRealizeChildRailPublication,
  vertices: number[],
  n: number,
  clock: (column: number) => number,
  turn: number,
): IAutoMovieSolidCycle.ICycle {
  const { band, rail } = child;
  return {
    kind: "end",
    vertices: vertices.slice(),
    chart: vertices.map((_: number, k: number): [number, number] => [
      band.length,
      clock(k),
    ]),
    neighbours: vertices.map(
      (_: number, k: number): IAutoMovieSolidCycle.INeighbour => {
        const next: number =
          k + 1 < n
            ? band.childPhases[k + 1]!
            : band.childPhases[0]! +
              Math.sign(band.childPhases[n - 1]! - band.childPhases[0]!) * turn;
        const phase: number = band.childPhases[k]!;
        return {
          face: child.index,
          from: [rail.at(phase), phase],
          to: [rail.at(next), next],
        };
      },
    ),
    ...constructionSplitRealizeEnds(child.edge, n, band.length).band,
  };
}
