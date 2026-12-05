import type {
  IAutoMovieQuadraticRow,
  IAutoMovieSolveQuadraticProgram,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import type { AutoMovieEngineXpbdSupportRows } from "../../physics/AutoMovieEngineXpbdSupportRows";

const ACCEPTANCE: number = 1e-6;

/** Solve a level and store its active constraints by their stable locations. */
export function prepareXpbdSupportLevel(
  bounded: readonly AutoMovieEngineXpbdSupportRows.IInequality[],
): (
  diagonal: number[],
  linear: number[],
  equalities: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow[],
  warm: AutoMovieEngineXpbdSupportRows.WarmPlace[],
) => number[] | null {
  /**
   * One level: the warm active-set solve, else the interior-point solve; the warm
   * keys become the level's active set, or none after the fallback.
   */
  const inequalities = bounded.map(({ row }) => row);
  const byPlace = bounded
    .map(({ place }, index) => ({ place, index }))
    .sort((a, b) => compareWarmPlace(a.place, b.place));
  return (diagonal, linear, equalities, warm) => {
    const previous: AutoMovieEngineXpbdSupportRows.WarmPlace[] = [...warm].sort(compareWarmPlace);
    const prefer: number[] = [];
    let next: number = 0;
    for (const { place, index } of byPlace) {
      while (
        next < previous.length &&
        compareWarmPlace(previous[next]!, place) < 0
      )
        ++next;
      if (
        next < previous.length &&
        compareWarmPlace(previous[next]!, place) === 0
      )
        prefer.push(index);
    }
    prefer.sort((a, b) => a - b);
    const solved: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetResult | null =
      AutoMovieEnginePhysics.solveXpbdDualActiveSet({
        diagonal,
        linear,
        equalities,
        inequalities,
        prefer,
      });
    warm.length = 0;
    if (solved !== null) {
      for (const i of solved.active) warm.push(bounded[i]!.place);
      return solved.primal;
    }
    const result: IAutoMovieSolveQuadraticProgram.IResult =
      AutoMovieEngineMath.solveQuadraticProgram({
        diagonal,
        linear,
        rows: [
          ...equalities.map(
            (
              row: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow,
            ): IAutoMovieQuadraticRow => ({
              indices: row.indices,
              weights: row.weights,
              lower: row.value,
              upper: row.value,
            }),
          ),
          ...inequalities.map(
            (
              row: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow,
            ): IAutoMovieQuadraticRow => ({
              indices: row.indices,
              weights: row.weights,
              lower: row.value,
              upper: null,
            }),
          ),
        ],
      });
    return result.status === 1 &&
      result.maximumViolation <= ACCEPTANCE
      ? result.primal
      : null;
  };
}

function compareWarmPlace(a: AutoMovieEngineXpbdSupportRows.WarmPlace, b: AutoMovieEngineXpbdSupportRows.WarmPlace): number {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3];
}
