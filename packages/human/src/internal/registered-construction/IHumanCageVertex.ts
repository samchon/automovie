import type { AutoMovieVector3Tuple } from "@automovie/interface";

export interface IHumanCageVertex {
  readonly point: AutoMovieVector3Tuple;
  readonly owner: string;
  readonly station: number;
  readonly phase: number;
}
