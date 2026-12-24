import type { IAutoMovieVector3 } from "@automovie/interface";

/** A walker made of formulas: a carrier at one height and legs of two links under it. */
export interface IWalk {
  /** The legs. All are equally high when they stand. */
  readonly legs: readonly IWalk.ILeg[];

  /** Metres per second along +Z. */
  readonly speed: number;

  /** Seconds from one begin of a stance to the next one of the same leg. */
  readonly period: number;

  /** Part of the period for which a leg stands. */
  readonly duty: number;

  /** Greatest height of a foot in its swing, metres. */
  readonly lift: number;

  /** Seconds that are recorded. */
  readonly seconds: number;
}
export namespace IWalk {
  /** One leg. */
  export interface ILeg {
    /** Name. Its links are named `<id>-upper`, `<id>-lower` and, with a sole, `<id>-foot`. */
    readonly id: string;

    /** Its first joint in the carrier. */
    readonly hip: IAutoMovieVector3;

    /** Length of the first link, metres. */
    readonly upper: number;

    /** Length of the second link, metres. */
    readonly lower: number;

    /** Place of the sole in a third link that stays level, or `null` for a leg that ends with the second one. */
    readonly sole: IAutoMovieVector3 | null;

    /** 1 when its middle joint points along +Z, -1 against it. */
    readonly ahead: 1 | -1;

    /** Part of the period by which it is later. */
    readonly phase: number;
  }

  /** The state of one leg at a second. */
  export interface IPlace {
    /** Degrees of the first joint about +X. */
    readonly first: number;

    /** Degrees of the second joint about +X. */
    readonly second: number;

    /** Places of both joints and of the lower end of the second link. */
    readonly places: readonly [hip: IAutoMovieVector3, middle: IAutoMovieVector3, end: IAutoMovieVector3];

    /** Whether it stands. */
    readonly stands: boolean;
  }
}
