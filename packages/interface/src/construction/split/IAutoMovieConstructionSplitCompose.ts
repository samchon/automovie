import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";
import type { IAutoMovieConstructionComposedEnd } from "../assembly/IAutoMovieConstructionComposedEnd";
import type { IAutoMovieSolidSurface } from "../solid/IAutoMovieSolidSurface";
import type { IAutoMovieConstructionSkinCut } from "./IAutoMovieConstructionSkinCut";
import type { IAutoMovieConstructionSplit } from "./IAutoMovieConstructionSplit";

/**
 * What a split derives from its declared planes
 * (`IAutoMovieConstructionSplit.ICut`, `ICompose`). A cut gives a child's rail
 * as its skin cut by planes written in a named frame. A composed end gives the
 * forks on the host's ring, the seam planes and every child's rail.
 */
export namespace IAutoMovieConstructionSplitCompose {
  /**
   * A section's planar frame before it becomes an `IBasis`: its origin and two
   * in-plane axes, each read as its first three components.
   */
  export interface IBasisFrame {
    /** The frame's origin, mm. */
    origin: readonly number[];

    /** The first in-plane axis; normalized into the basis's `x`. */
    u: readonly number[];

    /** The second in-plane axis; normalized into the basis's `y`. */
    v: readonly number[];
  }

  /** The host's end ring as a composed end reads it. */
  export interface IHostRing {
    /** The host face's surface, mm. */
    surface: IAutoMovieSolidSurface;

    /** The host end section's station on that surface, mm. */
    station: number;

    /**
     * The host end section's frame, which places the composed end's plane
     * unless the declaration writes it in the tree's frame.
     */
    basis: IBasis;
  }

  /** What `derive` builds a composed end from. */
  export interface IDeriveInput {
    /** The split's declared composed end. */
    compose: IAutoMovieConstructionSplit.ICompose;

    /** The host's end ring and frame. */
    host: IHostRing;

    /** The children in the declaration's order; neighbours are consecutive. */
    children: readonly IChild[];

    /**
     * The band's column count, which also sets the phases at which sections and
     * cuts are sampled.
     */
    count: number;
  }

  /** An orthonormal frame in kernel coordinates. */
  export interface IBasis {
    /** The origin, mm. */
    origin: AutoMovieVector3Tuple;

    /** The first axis, unit. */
    x: AutoMovieVector3Tuple;

    /** The second axis, unit. */
    y: AutoMovieVector3Tuple;

    /** The third axis, unit. */
    z: AutoMovieVector3Tuple;
  }

  /** One child as the derivations read it. */
  export interface IChild {
    /** The child face's name in refusals. */
    name: string;

    /** The child's skin. */
    surface: IAutoMovieSolidSurface;

    /** The station's sign into the child's kept side. */
    into: 1 | -1;

    /** The child's own stations inside its domain, increasing, mm. */
    stations: readonly number[];

    /** The child's declared rail distance, mm. */
    rail: number;

    /** The child's facing end section's frame, its third axis into the child. */
    basis: IBasis;
  }

  /** What a composed end gives the split. */
  export interface IDerived {
    /** Each seam's host phases `[a, b]` in the split's own convention, radians. */
    seams: [number, number][];

    /** Each seam plane's bisector, unit. */
    headings: AutoMovieVector3Tuple[];

    /**
     * Each seam's valley as the seam's knots `[along, depth]`, mm, in the
     * seam's plane coordinates from its first fork on the host's ring
     * (`AutoMovieCoreConstructionSplitSeam.create`). At each place along the
     * chord, it is the deeper of the two children's cuts by the seam plane.
     */
    valleys: [number, number][][];

    /**
     * How far the host's end ring stands from the composed outline in the end
     * plane, mm: the greatest and the mean over the ring's samples.
     */
    host: IDerivedHost;

    /** Each child's rail. */
    cuts: IAutoMovieConstructionSkinCut.ICut[];

    /** The composition the rest was derived from. */
    composition: IAutoMovieConstructionComposedEnd.IComposition;
  }

  /** Distance of the host's end ring from the composed outline, mm. */
  export interface IDerivedHost {
    /** Greatest distance over the ring's samples, mm. */
    max: number;

    /** Mean distance over the ring's samples, mm. */
    mean: number;
  }
}
