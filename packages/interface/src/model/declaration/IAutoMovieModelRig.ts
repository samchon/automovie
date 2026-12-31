import type { IAutoMovieRig } from "../../rig/IAutoMovieRig";
import type { IAutoMovieRigBend } from "../../rig/IAutoMovieRigBend";
import type { IAutoMovieRigCoordinate } from "../../rig/IAutoMovieRigCoordinate";
import type { IAutoMovieRigEnd } from "../../rig/IAutoMovieRigEnd";
import type { IAutoMovieRigFreedom } from "../../rig/IAutoMovieRigFreedom";
import type { IAutoMovieRigSite } from "../../rig/IAutoMovieRigSite";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";
import type { IAutoMovieModelCoupling } from "./IAutoMovieModelCoupling";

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
    | "shares"
    | "channels"
    | "carriers"
    | "restPairs"
    | "symmetries"
    | "habits"
    | "materials"
    | "loose"
    | "relations"
    | "landmarks"
    | "sounds"
  > {
  /**
   * The part whose frame the root link has at rest and whose id it takes. It rides no
   * joint. Absent, the root link is `root`, in the model's own frame.
   */
  readonly root?: string;

  /**
   * What ties its coordinates to each other: gears, linkages, latches and pawls. Those of the
   * copies of a repeat stand in the repeat.
   */
  readonly couplings?: readonly IAutoMovieModelCoupling[];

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

  /**
   * A site at a place of the model. The joint that carries the part of its place carries
   * it too.
   */
  export interface ISite extends Omit<IAutoMovieRigSite, "on" | "surface"> {
    /** Its place at rest, `+Y` outward. */
    readonly at: IAutoMovieModelAnchor;

    /**
     * No fault where the `touch` of `at` finds no corner that reaches the floor, as on a
     * body whose legs are too long to sit. The site and the ends at it are then left out.
     * Absent, a finding tells it.
     */
    readonly optional?: true;

    /**
     * Its surface. Absent, it is the face that the solids of its link have in its plane, of
     * their material, and a point where they have none.
     */
    readonly surface?: IAutoMovieRigSite["surface"];
  }

  /** An end whose rest place may be left out. */
  export interface IEnd
    extends
      Omit<IAutoMovieRigEnd, "bend" | "rest">,
      Partial<Pick<IAutoMovieRigEnd, "rest">> {
    /**
     * What decides the freedom that a held site leaves in the chain. Absent, the rest
     * values of the joints decide.
     */
    readonly bend?: IAutoMovieRigBend | IAutoMovieModelRig.IFold;
  }

  /**
   * A chain that shortens by the turn of one joint, such as a knee.
   *
   * The compiler makes the way to which the joint gives in out of it, which is opposite
   * to the way that the turn carries the site.
   */
  export interface IFold {
    readonly type: "fold";

    /** The joint. Its first axis is the one that folds. */
    readonly joint: string;

    /** The sense of its turn as the chain folds. */
    readonly direction: 1 | -1;
  }
}
