import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieVector2,
} from "@automovie/interface";

/** One piece drawn where the unknowns have given values. */
export interface IGarmentDrawing {
  /** Names of points that no construction finds. Their coordinates are NaN. */
  readonly lost: readonly string[];

  readonly point: (point: IAutoMovieGarmentDeclaration.Point) => IAutoMovieVector2;

  readonly read: (figure: IAutoMovieGarmentDeclaration.Coordinate) => number;

  /** Sample a run from its start to the next run's, both included. */
  readonly run: (id: string) => IAutoMovieVector2[];
}
