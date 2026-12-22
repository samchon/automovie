import type { AutoMovieGeometryBodySolveOperations as Solve } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBodyMoment } from "./IBodyMoment";
import type { IBodyRefusal } from "./IBodyRefusal";
import type { IBodySource } from "./IBodySource";

/** A film second at which the limits of the bodies are read, with what the search knows of it. */
export interface IBodySite {
  readonly time: number;
  /** The left limit of the time and the time itself where they differ, else one of them. */
  readonly readings: readonly IBodySite.IReading[];
  /** For each actor the change that takes back a jump of the reference here, null where nobody jumps. */
  readonly jumps: IBodyMoment["jumps"] | null;
  /** Whether a change is asked for even where every limit is kept. */
  readonly sought: boolean;
  /** Whether the reference may be shown here. */
  idle: boolean;
  /**
   * The change here once it is a key, the variables of every actor in order: one
   * for each side of a jump, else one. The curve runs through it.
   */
  values: readonly Float64Array[] | null;
  /** Whether it was read halfway between two others, because a limit may peak there. */
  readonly halfway: boolean;
  /** Why it misses a limit for good. Nothing more is asked of it then. */
  refused: IBodySite.IRefused | null;
}

/** Companion types of {@link IBodySite}. */
export namespace IBodySite {
  /** One side of the time under the curve read last. */
  export interface IReading {
    readonly moment: IBodyMoment;
    /** The change and the rate that the shares were read at. */
    readonly change: Float64Array;
    readonly rate: Float64Array;
    shares: Float64Array;
    /** The limits passed, and those of them that read the rate. */
    passed: number;
    hurried: number;
    /** Whether a freedom that it reads has changed since. */
    stale: boolean;
    /**
     * Where the limits of its pose stopped a mass centre short of a planned place.
     * It may move no further that way: for a set without hollows, the way from its
     * nearest point to a place outside bounds the whole set.
     */
    readonly stops: IStop[];
  }
  export interface IStop {
    readonly actor: number;
    /** The level way that is closed, one metre long. */
    readonly normal: Vector;
    /** Where the centre came to. */
    readonly at: Vector;
  }
  export interface IRefused {
    readonly refusal: IBodyRefusal;
    /** The largest violation, in row scales. */
    readonly violation: number;
    /** What the solve found for its rows, from which its neighbour may begin. */
    readonly held: readonly { readonly source: IBodySource; readonly held: Solve.IConstrainedHeld }[];
  }
}
