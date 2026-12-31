import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieDirections } from "../staging/term/IAutoMovieDirections";
import type { IAutoMovieRigSiteOnLink } from "./IAutoMovieRigSiteOnLink";
import type { IAutoMovieRigSiteOnLoose } from "./IAutoMovieRigSiteOnLoose";
import type { IAutoMovieRigSurface } from "./IAutoMovieRigSurface";

/**
 * A named frame with the surface around it, where the rig can touch, hold or be
 * held.
 *
 * `+Y` is the outward normal. `+X` runs along an edge or a curve.
 */
export interface IAutoMovieRigSite {
  /** Id among links, sites and loose parts. */
  readonly id: string;

  /** What it is fixed to. */
  readonly on: IAutoMovieRigSite.IOwner;

  /** Its surface. */
  readonly surface: IAutoMovieRigSurface;

  /** Id of a material of the rig. Absent, a solve that needs friction assumes one and warns. */
  readonly material?: string;

  /**
   * Unit axis in the site's frame about which its surface rolls over another
   * one. Absent, the surface does not roll by itself.
   */
  readonly rolls?: IAutoMovieVector3;

  /**
   * How it repeats when it is turned, such as a flat handle after half a turn. A relation
   * that holds that turn takes the nearest of the equal places at its begin and keeps it.
   * Absent, it fits at one turn only. One that fits at any turn leaves it open in `holds`.
   */
  readonly turns?: IAutoMovieRigSite.ITurns;

  /**
   * Default directions for a relation without its own hold. The first site
   * that states them, in the order `a`, `b`, supplies the whole default in
   * the relation's axes. If neither does, all six directions are held at zero.
   */
  readonly holds?: IAutoMovieDirections;

  /**
   * Greatest force that may press on it, newtons. Absent, no limit is stated
   * and none is assumed.
   *
   * @exclusiveMinimum 0
   */
  readonly load?: number;

  /**
   * Greatest force that it can hold against its normal, newtons. Absent, no
   * limit is stated and none is assumed.
   *
   * @exclusiveMinimum 0
   */
  readonly pull?: number;

  /**
   * Corners of the part of the surface on which the body presses by habit, in
   * the site's frame, metres. Absent, the whole surface counts alike.
   *
   * @minItems 1
   */
  readonly habit?: readonly IAutoMovieVector3[];
}
export namespace IAutoMovieRigSite {
  /** The turns after which a site is the same again. */
  export interface ITurns {
    /** Unit axis through the origin of the site, in its frame. */
    readonly about: IAutoMovieVector3;

    /**
     * How often it fits in one whole turn, evenly spread.
     *
     * @type uint32
     * @minimum 2
     */
    readonly count: number;
  }

  /** The part that carries the site. */
  export type IOwner = IAutoMovieRigSiteOnLink | IAutoMovieRigSiteOnLoose;
}
