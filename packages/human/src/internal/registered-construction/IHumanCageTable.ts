import type { IAutoMovieSubdivisionStencilTable } from "@automovie/interface";

export interface IHumanCageTable {
  readonly stencils: IAutoMovieSubdivisionStencilTable;
  readonly coordinates: number[];
  readonly owners: string[];
}
