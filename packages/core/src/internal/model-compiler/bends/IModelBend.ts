import type { IAutoMovieModelBend } from "@automovie/interface";

/** A bending bar with its links decided. */
export interface IModelBend {
  /** The declared bend. */
  readonly declared: IAutoMovieModelBend;

  /** The number of links. */
  readonly links: number;

  /** Length of a link, metres; the last one also takes the straight rest. */
  readonly link: number;

  /** The greatest turn of each hinge either way, degrees. */
  readonly turn: number;
}
