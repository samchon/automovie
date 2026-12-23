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

  /** Id of a material of the rig. Absent, a solve that needs friction refuses. */
  readonly material?: string;

  /**
   * Unit axis in the site's frame about which its surface rolls over another
   * one. Absent, the surface does not roll by itself.
   */
  readonly rolls?: IAutoMovieVector3;

  /**
   * What a relation with this site holds when the relation does not state it.
   * Absent, a relation holds all six directions.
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
   * Greatest force that it can hold against its normal, newtons, such as a grip
   * or a hook. Absent, no limit is stated and none is assumed.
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
  /** The part that carries the site. */
  export type IOwner = IAutoMovieRigSiteOnLink | IAutoMovieRigSiteOnLoose;
}
