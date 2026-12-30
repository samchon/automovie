import type { IAutoMovieCompilerNode } from "../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieLandmarkSet } from "../render/inspection/IAutoMovieLandmarkSet";
import type { IAutoMovieRigCarrier } from "./IAutoMovieRigCarrier";
import type { IAutoMovieRigChannel } from "./IAutoMovieRigChannel";
import type { IAutoMovieRigCoupling } from "./IAutoMovieRigCoupling";
import type { IAutoMovieRigEnd } from "./IAutoMovieRigEnd";
import type { IAutoMovieRigHabit } from "./IAutoMovieRigHabit";
import type { IAutoMovieRigJoint } from "./IAutoMovieRigJoint";
import type { IAutoMovieRigLink } from "./IAutoMovieRigLink";
import type { IAutoMovieRigLoose } from "./IAutoMovieRigLoose";
import type { IAutoMovieRigMaterial } from "./IAutoMovieRigMaterial";
import type { IAutoMovieRigRelation } from "./IAutoMovieRigRelation";
import type { IAutoMovieRigShare } from "./IAutoMovieRigShare";
import type { IAutoMovieRigSite } from "./IAutoMovieRigSite";
import type { IAutoMovieRigSound } from "./IAutoMovieRigSound";
import type { IAutoMovieRigSymmetry } from "./IAutoMovieRigSymmetry";

/**
 * One jointed body as data: anything that moves, carries or is touched.
 *
 * A rig states a tree of links with their joints, and everything a solve may
 * ask about them. No field has a default taken from a kind of body. A field
 * that may be absent says what its absence means. A solve that needs an absent
 * value assumes one, and a warning names the field and the number taken.
 *
 * Ids of links, sites and loose parts share one namespace, because frames name
 * them. Ids of joints, shares and channels share another one, because
 * coordinates name them.
 *
 * An absent list states that the rig has none of its members.
 *
 * This form is open to change until the plans that are built on it have been
 * compared. A reader states what it needs and does not build on a detail.
 */
export interface IAutoMovieRig extends IAutoMovieCompilerNode {
  /** The root's tag. */
  readonly type: "rig";

  /**
   * The links. Exactly one of them is no joint's child, and it is the root.
   *
   * @minItems 1
   */
  readonly links: readonly IAutoMovieRigLink[];

  /** The joints, each the only one that leads to its child. */
  readonly joints?: readonly IAutoMovieRigJoint[];

  /** Named scalars that move no link. */
  readonly channels?: readonly IAutoMovieRigChannel[];

  /**
   * The public controls of an assembled part model, by name. Each names its joint
   * or channel in this rig and, where needed, a particular axis of that joint.
   * Absent, there is no separate table of public names.
   */
  readonly controls?: Readonly<Record<string, {
    readonly target: string;
    readonly axisId?: string;
  }>>;

  /** What several coordinates owe each other. */
  readonly couplings?: readonly IAutoMovieRigCoupling[];

  /** Turns or lengths that several joints divide among them. */
  readonly shares?: readonly IAutoMovieRigShare[];

  /** Named frames with the surfaces that touch, hold and are held. */
  readonly sites?: readonly IAutoMovieRigSite[];

  /**
   * Unordered pairs of contact sites that correspond at rest.
   *
   * State each pair once. Either site may ride any link or loose part.
   * A pair imposes no constraint on their poses and supplies no motion map.
   * A missing site, a self-pair or a repeated pair leaves that row out.
   */
  readonly restPairs?: readonly IAutoMovieRig.IRestPair[];

  /** Chains that end at a site. */
  readonly ends?: readonly IAutoMovieRigEnd[];

  /** Links whose place follows from the ends they stand on. */
  readonly carriers?: readonly IAutoMovieRigCarrier[];

  /** Maps of the rig onto itself. */
  readonly symmetries?: readonly IAutoMovieRigSymmetry[];

  /** Parts that move by their own mechanics. */
  readonly loose?: readonly IAutoMovieRigLoose[];

  /** Surface responses that sites, solids and loose parts name. */
  readonly materials?: readonly IAutoMovieRigMaterial[];

  /**
   * What its parts keep to each other in every pose. A motion keeps it like a
   * range, and a question about the rig alone can prove it.
   */
  readonly relations?: readonly IAutoMovieRigRelation[];

  /**
   * Its keypoint pictures, each a set of named points with what is drawn between
   * them. A place at a joint names a link or a site here, and its offset lies in
   * that frame, so whoever has the frames of a pose can place it. A place on a
   * surface needs the drawn body as well.
   *
   * No solve reads them. They touch and hold nothing: a point that does is a
   * site.
   */
  readonly landmarks?: readonly IAutoMovieLandmarkSet[];

  /**
   * What it does to make each of its sounds. Whoever writes a staging lets the
   * body show them at the times of a recording. No solve reads them.
   */
  readonly sounds?: readonly IAutoMovieRigSound[];

  /** Rest rhythms and amplitudes, for whoever writes additions for this rig. */
  readonly habits?: readonly IAutoMovieRigHabit[];
}

export namespace IAutoMovieRig {
  /** Correspondence between two distinct contact sites at rest. */
  export interface IRestPair {
    /** Id of one site. */
    readonly from: string;
    /** Id of the other site. */
    readonly to: string;
  }
}
