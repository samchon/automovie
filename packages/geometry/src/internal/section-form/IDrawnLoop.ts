import type { IAutoMovieVector2 } from "@automovie/interface";

import type { IDrawnEnclosure } from "./IDrawnEnclosure";
import type { IDrawnLine } from "./IDrawnLine";

/** The lines of a loop along its stations, in metres. */
export interface IDrawnLoop {
  /** Rising stations of its sections and of the points of its guides. */
  readonly marks: readonly number[];

  /** Phases of all knots of all sections, increasing. */
  readonly knots: readonly number[];

  /** Read a candidate column for subdivision. */
  column(phase: number): IDrawnColumn;

  /** The line of a phase through its marks. */
  line(phase: number): IDrawnLine;

  /** Enclose the lines at an end over phases `from` to `to`, which no knot divides. */
  enclose(end: "first" | "last", from: number, to: number): IDrawnEnclosure;
}

interface IDrawnColumn {
  /** Where the line passes each mark, in metres. */
  readonly points: readonly IAutoMovieVector2[];

  /** Prepare the line only if subdivision accepts the column. */
  readonly line: IDrawnLine;
}
