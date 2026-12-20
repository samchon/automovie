import type {
  IAutoMovieConstraintError,
  IAutoMovieMotionGround,
  IAutoMovieMotionInterval,
  IAutoMovieMotionMoved,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareGroundImprint } from "../internal/ground-imprint/prepareGroundImprint";
import { prepareImprintField } from "../internal/ground-imprint/prepareImprintField";

/** Prepare persistent footprints, wheel-track sections and other presses. */
export namespace AutoMovieGeometryGroundImprint {
  /** A plane at a world height and the contacts that deform it. */
  export interface IField extends Pick<IProps, "contacts" | "material"> {
    readonly level: number;
  }

  /**
   * Redistribute uncompressed soil and settle it to the repose limit.
   *
   * Each disjoint press acts at its start and leaves a permanent mark.
   * Erosion can refill part of the indentation. The film reads the settled
   * grid with zero velocity and a bilinear normal from the +X,+Z cell at
   * a lattice vertex. The grid and pressure law are those of prepare.
   */
  export function field(
    props: IField,
  ): IAutoMovieResult<IAutoMovieMotionMoved.ISurface, IAutoMovieConstraintError, null> {
    return prepareImprintField(props);
  }

  /** A uniformly compliant material with a fixed sample spacing. */
  export interface IMaterial {
    /** Penetration per pascal in m/Pa, zero for rigid ground. */
    compliance: number;

    /** Maximum penetration below the original ground in metres. */
    depth: number;

    /**
     * Fraction of displaced volume retained by compression, from 0 to 1.
     *
     * @minimum 0
     * @maximum 1
     */
    compression: number;

    /**
     * Maximum slope of the imprint displacement, in (0, 90] degrees.
     *
     * @exclusiveMinimum 0
     * @maximum 90
     */
    repose: number;

    /** Spacing in metres of the XZ sample grid rooted at world zero. */
    spacing: number;
  }

  /** An imposed step of constant load on a fixed footprint. */
  export interface IContact extends IAutoMovieMotionInterval {
    /** The world XZ outline in metres, read at the start of a loaded soft contact. */
    outline: (t: number) => readonly IAutoMovieVector3[];

    /**
     * A nonnegative vertical load in newtons, uniform over the outline.
     *
     * @minimum 0
     */
    load: number;
  }

  /** One ground support and its authored contact intervals. */
  export interface IProps {
    /** The undisturbed support, with pure height and optional sample readers. */
    ground: IAutoMovieMotionGround;

    /** Depth, compression and sample grid of the ground. */
    material: IMaterial;

    /** Contacts in nondecreasing start order on the film clock. */
    contacts: readonly IContact[];
  }

  /** A fully pressed imprint event. */
  export interface IPrint {
    /** Zero-based index of the authored contact. */
    contact: number;

    /** Maximum displacement below undisturbed ground in metres. */
    depth: number;

    /** Film second the print reaches its full depth. */
    time: number;
  }

  /** Immutable imprint history and active penetration readers. */
  export interface IPrepared {
    /** Bind the support at film second t, including impressions made at t. */
    at: (t: number) => IAutoMovieMotionGround;

    /** Impression events ordered by start, then by authored index. */
    prints: readonly IPrint[];

    /** Bind a contact index. The reader gives penetration in metres at t. */
    sunk: (contact: number) => (t: number) => number;
  }

  /**
   * Permanently lower the sample columns under each admitted press.
   *
   * Positive-depth presses require full compression and disjoint, simple
   * rectilinear XZ outlines. Supply each corner as an integer times the grid
   * spacing. Each outline encloses an interior grid vertex. Boundary vertices
   * keep their original height. Bilinear interpolation blends each lowered
   * vertex with its neighbours. The normal is unknown on the closed outline.
   * Author a wheel track as fixed sections with their own start times.
   *
   * Uniform pressure times compliance gives depth up to the material cap
   * (FHWA NHI-05-037 §4.4, Winkler foundation). That depth prescribes the
   * irreversible column lowering in Sumner, O'Brien and Hodgins 1999 §3.2,
   * in the full-compression case. Presses whose displacement would require
   * further erosion are refused. The displacement slope equals the actual
   * surface slope on level ground.
   *
   * A contact is fully pressed at its start and sunk through its half-open
   * interval. The surface keeps the impression after release. A contact that
   * makes no impression and an unknown contact index both read zero.
   * All seconds share one spatial index. Where footprints touch, the earliest
   * authored press that has started owns the shared edge or corner sample.
   *
   * @param props The support, material and ordered contacts on one clock.
   * @returns Prepared readers or the material and contact errors in input order.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieResult<IPrepared, IAutoMovieConstraintError, null> {
    return prepareGroundImprint(props);
  }
}
