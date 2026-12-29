import type { IAutoMovieVector2 } from "@automovie/interface";

/** The lines of a loop along its stations, in metres. */
export interface IDrawnLoop {
  /** Rising stations of its sections and of the points of its guides. */
  readonly marks: readonly number[];

  /** Phases of all knots of all sections, increasing. */
  readonly knots: readonly number[];

  /** Where the line of a phase passes each mark. */
  passes(phase: number): readonly IAutoMovieVector2[];

  /** The line of a phase through its marks. */
  line(phase: number): (station: number) => IAutoMovieVector2;

  /** Build the line through pre-read mark passes without re-evaluating `passes(phase)`. */
  lineFrom?(passes: readonly IAutoMovieVector2[]): (station: number) => IAutoMovieVector2;
}
