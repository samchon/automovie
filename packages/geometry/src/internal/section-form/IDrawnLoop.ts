import type { IAutoMovieVector2 } from "@automovie/interface";

/** The lines of a loop along its stations, in metres. */
export interface IDrawnLoop {
  /** Rising stations of its sections and of the points of its guides. */
  readonly marks: readonly number[];

  /** Phases of all knots of all sections, increasing. */
  readonly knots: readonly number[];

  /** Read a candidate column for subdivision. */
  column(phase: number): IDrawnColumn;

  /** The line of a phase through its marks. */
  line(phase: number): (station: number) => IAutoMovieVector2;
}

interface IDrawnColumn {
  /** Where the line passes each mark, in metres. */
  readonly points: readonly IAutoMovieVector2[];

  /** Prepare the line only if subdivision accepts the column. */
  readonly line: (station: number) => IAutoMovieVector2;
}
