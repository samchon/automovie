import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { ILoftOutline } from "./ILoftOutline";

/** The outlines of a loop's sections over one shared phase, and what guides them between. */
export interface ILoftLoop {
  /** Stations of the sections, increasing, in millimetres. */
  readonly stations: readonly number[];

  /** The outline of each section. */
  readonly outlines: readonly ILoftOutline[];

  /** Phases where some section has a corner, increasing. */
  readonly corners: number[];

  /** Phases of all knots of all sections, increasing. */
  readonly knots: number[];

  readonly guides: readonly ILoftLoop.IGuide[];
}

export namespace ILoftLoop {
  /** The path of one joined knot. */
  export interface IGuide {
    /** Phase of the knot. */
    readonly joint: number;

    /** Ways in phase to the joined knots before it and after it. */
    readonly before: number;
    readonly after: number;

    /** Stations between the sections and the points there, in millimetres. */
    readonly points: readonly { readonly station: number; readonly point: AutoMovieVector2Tuple }[];
  }
}
