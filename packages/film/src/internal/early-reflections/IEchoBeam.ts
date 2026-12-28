import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IReflector } from "./IReflector";

/** Every way of a sound that met the same faces in the same order. */
export interface IEchoBeam {
  /** The last face that it met. */
  readonly face: IReflector;

  /** The mirror image of the source in all of them. */
  readonly image: IAutoMovieVector3;

  /** The beam that met this face, or null where the source itself did. */
  readonly before: IEchoBeam | null;

  /**
   * Whether a way can reach a place. It is never false for a place that a way reaches, and
   * may be true behind another face or beside one with a hollow outline.
   */
  readonly reaches: (place: IAutoMovieVector3) => boolean;
}
