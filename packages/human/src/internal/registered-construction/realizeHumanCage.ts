import type { IAutoMovieConstructionRealization, IAutoMovieHumanEyelid } from "@automovie/interface";

import type { IHumanCage } from "./IHumanCage";
import type { IHumanCageTable } from "./IHumanCageTable";
import { fitHumanCage } from "./fitHumanCage";
import { supportHumanCageMargin } from "./supportHumanCageMargin";

export function realizeHumanCage(
  cage: IHumanCage,
  table: IHumanCageTable,
  lids: readonly IAutoMovieHumanEyelid.IColumns[] = [],
): IAutoMovieConstructionRealization.IMesh {
  const { stencils, owners, coordinates } = table;
  const positions: Float64Array = fitHumanCage(cage, stencils);
  for (const lid of lids)
    supportHumanCageMargin(positions, stencils.semanticLoops[`${lid.name}.posterior`]!, lid.globe);
  return {
    positions: Array.from(positions, (mm: number) => mm / 1000),
    indices: Array.from(stencils.triangles),
    owners,
    coordinates,
  };
}
