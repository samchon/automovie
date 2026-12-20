import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import type { IHumanCage } from "./IHumanCage";
import type { IHumanCageTable } from "./IHumanCageTable";
import { fitHumanCage } from "./fitHumanCage";

export function realizeHumanCage(cage: IHumanCage, table: IHumanCageTable): IAutoMovieConstructionRealization.IMesh {
  const { stencils, owners, coordinates } = table;
  const positions: Float64Array = fitHumanCage(cage, stencils);
  return {
    positions: Array.from(positions, (mm: number) => mm / 1000),
    indices: Array.from(stencils.triangles),
    owners,
    coordinates,
  };
}
