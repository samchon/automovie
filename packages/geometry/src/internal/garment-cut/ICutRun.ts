import type {
  IAutoMovieGarmentDart,
  IAutoMovieGarmentEdge,
  IAutoMovieGarmentNotch,
} from "@automovie/interface";

export interface ICutRun {
  readonly edge: IAutoMovieGarmentEdge;
  readonly panel: string;
  readonly length: number;
  /** Metres within which two stations share one vertex. */
  readonly near: number;
  /** Largest distance between neighbouring vertices of the run's piece. Absent: only its corners are vertices. */
  readonly spacing?: number;
  readonly darts: readonly IAutoMovieGarmentDart[];
  readonly stations: Map<number, { index: number }>;
  readonly notches: IAutoMovieGarmentNotch[];
  readonly covered: [number, number][];
}
