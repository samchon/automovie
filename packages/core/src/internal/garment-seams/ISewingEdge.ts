import type { IAutoMovieGarmentEdge } from "@automovie/interface";

export interface ISewingEdge {
  readonly source: IAutoMovieGarmentEdge;
  readonly path: string;
  readonly length: number;
  readonly fractions: number[];
  readonly stations: Map<number, number>;
  readonly claims: [number, number][];
  readonly index: number;
  readonly count: number;
}
