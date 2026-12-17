import type { IAutoMovieVector2 } from "@automovie/interface";

export interface ISewingMesh {
  readonly flat: IAutoMovieVector2[];
  readonly panels: string[];
  readonly indices: number[];
  /** Opening bounded by the outline from each draw vertex to its successor. */
  readonly openings: Map<number, string>;
  /** Counterclockwise triples of cloth folded behind the surface by darts. */
  readonly folds: number[];
}
