import { AutoMovieGeometryDenseLinearAlgebraOperations } from "@automovie/geometry";
import type { AutoMovieHumanSex } from "@automovie/interface";

import { HUMAN_MEASURE_ROWS } from "./HUMAN_MEASURE_ROWS";
import type { HumanMeasureName } from "./HumanMeasureName";

/**
 * Prepare the normal system of one survey. Only the population and the observed sites
 * enter the left side. In particular, the trial breadth of the shoulders and the
 * breadth it gives the final estimate have the same factor. An unreachable breadth
 * leaves its site out, so the final estimate then has a different factor.
 */
export function prepareHumanMeasureSystem() {
  let last: { sex: AutoMovieHumanSex; sites: readonly HumanMeasureName[]; solve: Solve } | undefined;
  return (
    sex: AutoMovieHumanSex,
    sites: readonly HumanMeasureName[],
  ): Solve => {
    if (
      last &&
      last.sex === sex &&
      sites.length === last.sites.length &&
      sites.every((
      site,
      i,
    ) => site === last!.sites[i])
    )
      return last.solve;
    const { rows, byName } = HUMAN_MEASURE_ROWS[sex];
    const size: number = rows[0]!.loadings.length;
    const matrix: number[][] = Array.from({ length: size }, (_, i) =>
      Array.from({ length: size }, (__, j) => i === j ? 1 : 0),
    );
    for (const site of sites) {
      const { loadings, own } = byName[site];
      loadings.forEach((loading, i) => {
        loadings.forEach((other, j) => {
          matrix[i]![j]! += (loading * other) / own;
        });
      });
    }
    // One on the diagonal and a sum of squares have no smaller pivot than one.
    const solve: Solve = AutoMovieGeometryDenseLinearAlgebraOperations.prepareDenseCholesky(matrix)!;
    last = { sex, sites: [...sites], solve };
    return solve;
  };
}

type Solve = (right: readonly number[]) => number[];
