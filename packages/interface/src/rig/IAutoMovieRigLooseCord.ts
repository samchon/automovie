import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelLine } from "../model/declaration/IAutoMovieModelLine";
import type { IAutoMovieRigLooseMatter } from "./IAutoMovieRigLooseMatter";

/** A long thin part: points joined in a row. */
export interface IAutoMovieRigLooseCord extends IAutoMovieRigLooseMatter {
  /** The variant. */
  readonly type: "cord";

  /** Whether the last point joins the first. */
  readonly closed: boolean;

  /** Round guides in order along the cord from its first point. Absent or empty, none. */
  readonly guides?: readonly IAutoMovieRigLooseCord.IGuide[];

  /**
   * Radius, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly radius: number;

  /**
   * How it is drawn where it ends, also where it was cut: cut off square, or half a ball.
   * Absent, `flat`.
   */
  readonly ends?: "flat" | "round";

  /**
   * Mass, kilograms per metre, without that which its `carries` state by themselves.
   *
   * @exclusiveMinimum 0
   */
  readonly density: number;

  /**
   * Force per unit of strain, newtons. `null` cannot be stretched.
   *
   * @exclusiveMinimum 0
   */
  readonly stretch: number | null;

  /**
   * Resistance to bending, newton square metres.
   *
   * @minimum 0
   */
  readonly bend: number;

  /**
   * Resistance to twisting, newton square metres.
   *
   * @minimum 0
   */
  readonly twist: number;

  /**
   * States that it is flat, such as a ribbon or a strap: it bends over its flat side by
   * `bend` and within that side by another number. Absent, `bend` holds in every direction.
   */
  readonly flat?: IAutoMovieRigLooseCord.IFlat;
}
export namespace IAutoMovieRigLooseCord {
  /** A round surface fixed to a rigid link. */
  export interface IGuide {
    /** Id of the link carrying the guide. */
    readonly link: string;

    /** Centre in the link's frame, metres. */
    readonly center: IAutoMovieVector3;

    /**
     * Distance from the centre or axis to the cord centreline at contact, metres.
     * It exceeds the cord's contact radius, half of `flat.thickness` when stated
     * and the cord's `radius` otherwise.
     *
     * @exclusiveMinimum 0
     */
    readonly radius: number;

    /** Unit axis of an infinite cylinder in the link's frame, or `null` for a sphere. */
    readonly axis: IAutoMovieVector3 | null;

    /** Unit direction toward the passing side in the link's frame, or `null` for the shorter way. */
    readonly side: IAutoMovieVector3 | null;

    /** Friction at the moving surface. Absent, the cord slides freely. */
    readonly drive?: IAutoMovieModelLine.IDrive;
  }

  /** The flat side of a cord. */
  export interface IFlat {
    /**
     * Unit direction out of the flat side of each piece at rest, as x, y, z in turn. A piece
     * joins a point to the next one, and the last to the first where the cord is closed.
     * What of the direction lies along the piece does not count.
     */
    readonly out: Float64Array;

    /**
     * Metres through its flat side. It touches other things with half of it, since a strap
     * comes to lie on that side. Absent, it touches with its `radius`.
     *
     * @exclusiveMinimum 0
     */
    readonly thickness?: number;

    /**
     * Resistance to bending within the flat side, newton square metres.
     *
     * @minimum 0
     */
    readonly bend: number;
  }
}
