import type { IAutoMovieRig } from "../../rig/IAutoMovieRig";
import type { IAutoMovieRigCoordinate } from "../../rig/IAutoMovieRigCoordinate";
import type { IAutoMovieRigEnd } from "../../rig/IAutoMovieRigEnd";
import type { IAutoMovieRigFreedom } from "../../rig/IAutoMovieRigFreedom";
import type { IAutoMovieRigSite } from "../../rig/IAutoMovieRigSite";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * What a model states for its rig beside what follows from its parts.
 *
 * The compiler makes links, joints, solids and masses from the parts. The names
 * here are ids of the model's own joints, parts and sites, so the declaration
 * stays one text.
 */
export interface IAutoMovieModelRig
  extends Pick<
    IAutoMovieRig,
    | "couplings"
    | "shares"
    | "channels"
    | "carriers"
    | "symmetries"
    | "habits"
    | "materials"
    | "loose"
    | "relations"
    | "landmarks"
    | "sounds"
  > {
  /**
   * Members that replace those of a made coordinate, such as the stiffness, damping,
   * friction and strength of a joint. A range may only become narrower, because the
   * measured one stands at the joint.
   */
  readonly coordinates?: readonly IAutoMovieModelRig.ICoordinate[];

  /** Sites beside the model's own. One with the id of a made site replaces it. */
  readonly sites?: readonly IAutoMovieModelRig.ISite[];

  /** The ends. An absent `rest` is the place that the rest values give. */
  readonly ends?: readonly IAutoMovieModelRig.IEnd[];
}
export namespace IAutoMovieModelRig {
  /** What is stated for one coordinate. */
  export interface ICoordinate extends Partial<IAutoMovieRigFreedom> {
    /** The coordinate. */
    readonly coordinate: IAutoMovieRigCoordinate;
  }

  /** A site at a place of the model. */
  export interface ISite extends Omit<IAutoMovieRigSite, "on"> {
    /** Its place at rest, `+Y` outward. */
    readonly at: IAutoMovieModelAnchor;
  }

  /** An end whose rest place may be left out. */
  export interface IEnd
    extends
      Omit<IAutoMovieRigEnd, "rest">,
      Partial<Pick<IAutoMovieRigEnd, "rest">> {}
}
