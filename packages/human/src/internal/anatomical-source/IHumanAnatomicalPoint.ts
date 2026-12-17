import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanAnatomicalSource } from "./IHumanAnatomicalSource";

/** A selected occurrence registered when the construction emits its row. */
export interface IHumanAnatomicalPoint {
  /** Declaration occurrence before any owner names are merged. */
  readonly source: IHumanAnatomicalSource;
  /**
   * Mesh owner ordinal after assembly.
   *
   * @type int64
   * @minimum 0
   */
  readonly owner: number;
  /** Original loft station in mm and phase in radians before normalization. */
  readonly chart: readonly [number, number];
  /** Emitted figure point in metres, including any adopted seam. */
  readonly position: Readonly<AutoMovieVector3Tuple>;
}
