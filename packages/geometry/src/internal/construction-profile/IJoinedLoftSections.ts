import type { IAutoMovieConstructionLoft } from "@automovie/interface";

/** Knots of a loop's sections over one shared phase. */
export interface IJoinedLoftSections {
  /** Phases of the joined knots, from zero; the first joins all sections. */
  joints: number[];

  /** Mark of each joint; absent for knots joined without one. */
  marks: (string | undefined)[];

  /** Each section's knots from the first joint on, and their phases. */
  sections: {
    knots: readonly IAutoMovieConstructionLoft.IKnot[];
    phases: number[];
  }[];
}
