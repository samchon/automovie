import type { IAutoMovieGarmentTopology } from "./IAutoMovieGarmentTopology";

/** A coarser mesh of a sewn garment that is moved in its place, and how it shows the garment. */
export interface IAutoMovieGarmentControl {
  /** Largest metres between neighbouring vertices along the sewn outlines. */
  readonly spacing: number;

  /** The same pieces, seams, openings, closures and sites with fewer particles. */
  readonly topology: IAutoMovieGarmentTopology;

  /** Where each particle of the garment lies on the coarser mesh. */
  readonly shown: readonly IAutoMovieGarmentControl.IPlace[];

  /** Where each particle of the coarser mesh lies on the garment. */
  readonly taken: readonly IAutoMovieGarmentControl.IPlace[];
}
export namespace IAutoMovieGarmentControl {
  /** A place of a cloth as shares of its particles, which sum to one. */
  export interface IPlace {
    readonly particles: readonly number[];
    readonly weights: readonly number[];
  }

  /** How far a coarser solve departs from the full one over a motion. */
  export interface ICertificate {
    /** Metres between a particle of both, over every particle and step. */
    readonly drift: { readonly mean: number; readonly p95: number; readonly maximum: number };

    /** Largest extension of a shown edge over its flat length, as a share of it. */
    readonly extension: number;

    /** Pairs of faces of the shown cloth and of what it lies on that cross, over every step. */
    readonly intersections: number;
  }
}
