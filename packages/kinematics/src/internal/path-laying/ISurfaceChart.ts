import type {
  IAutoMovieSurfacePlace,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { Bounds } from "../path-playing/Bounds";

/**
 * A surface with coordinates in which the shortest way between two places is straight.
 *
 * The coordinates of a plane and of an unrolled side are its metres. Those of a ball are
 * places in space, whose straight lines lie under its great circles. A line has one, the
 * metres of the frame that runs along it.
 */
export interface ISurfaceChart {
  /**
   * The coordinates of a declared place, with the metres by which it lies outside of the surface.
   * A plane and a side go on past their border. On a line the nearest place counts.
   */
  readonly locate: (
    place: IAutoMovieSurfacePlace,
  ) => { readonly at: readonly number[]; readonly out: number };

  /** The coordinates nearest to a place in space, with its metres from the surface. */
  readonly enter: (
    place: IAutoMovieVector3,
  ) => { readonly at: readonly number[]; readonly miss: number };

  /** The coordinates of a direction in space at a place on the surface. */
  readonly turn: (
    place: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ) => readonly number[];

  /**
   * The place in space of coordinates that change at a rate, with its own rate. Where the bend of
   * the surface jumps, the side of the coordinates `toward` counts. Absent, either one does.
   */
  readonly lift: (
    at: readonly number[],
    rate: readonly number[],
    toward?: readonly number[],
  ) => { readonly place: IAutoMovieVector3; readonly rate: IAutoMovieVector3 };

  /** The outward direction at coordinates that change at a rate, with its change on the same side. */
  readonly up: (
    at: readonly number[],
    rate: readonly number[],
    toward?: readonly number[],
  ) => { readonly direction: IAutoMovieVector3; readonly change: IAutoMovieVector3 };

  /**
   * Greatest sizes of the derivatives of both over the share of an interval, or `null` when they
   * have no bound. No jump of the bend lies inside the interval.
   *
   * @param terms Coefficients of each coordinate from the lowest order up.
   */
  readonly bounds: (
    terms: readonly (readonly number[])[],
    from: number,
    to: number,
  ) => { readonly place: Bounds; readonly up: Bounds } | null;

  /** After how much the last coordinate comes to the same place, or `null`. */
  readonly period: number | null;

  /** Greatest angle between two neighbours as they are seen from the origin, radians, or `null`. */
  readonly widest: number | null;

  /** Values of the only coordinate at which the bend of the surface jumps. */
  readonly breaks: readonly number[];

  /** Metres of the straight way between two places that lie outside the border. */
  readonly outside: (from: readonly number[], to: readonly number[]) => number;
}
