import type { IAutoMovieLoftChain } from "@automovie/interface";

import { AutoMovieEngineLoftSection } from "../../geometry/AutoMovieEngineLoftSection";
import { AutoMovieEngineLoftSectionSource } from "../../geometry/AutoMovieEngineLoftSectionSource";

/*
 * Validate each chain's own density and binding without copying or changing it.
 */
export function constructionBoundaryRows(chain: IAutoMovieLoftChain): string | null {
  if (chain.order <= 0 || chain.layers.length < 2)
    return `The native end of ${chain.name} has no valid section density/domain.`;
  for (let index: number = 0; index < chain.layers.length; index++) {
    const layer: IAutoMovieLoftChain.ILayer = chain.layers[index]!;
    if (index > 0 && layer.y <= chain.layers[index - 1]!.y)
      return `The native chain ${chain.name} has no increasing regular domain.`;
    for (const key of ["coefficients", "slopes", "curvatures"] as const) {
      const row: number[] | undefined = layer[key];
      if (key === "curvatures" && row === undefined) continue;
      if (row === undefined || row.length !== 2 * chain.order)
        return `The native chain ${chain.name} has incompatible density rows.`;
    }
    AutoMovieEngineLoftSectionSource.validate(chain, index, index);
  }
  if (!AutoMovieEngineLoftSection.regular(chain))
    return `The native chain ${chain.name} has unavailable physical2 or an incomplete adjoining law.`;
  return null;
}
