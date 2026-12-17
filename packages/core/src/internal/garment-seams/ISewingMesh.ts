import type { IAutoMovieVector2 } from "@automovie/interface";

export interface ISewingMesh {
  readonly flat: IAutoMovieVector2[];
  readonly panels: string[];
  readonly indices: number[];
  readonly openings: Map<number, string>;
}
