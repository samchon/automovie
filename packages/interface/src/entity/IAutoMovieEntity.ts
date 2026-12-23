import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieMotionPose } from "../motion/schedule/IAutoMovieMotionPose";
import type { IAutoMovieMotionSlot } from "../motion/schedule/IAutoMovieMotionSlot";
import type { IAutoMovieArticulatedRig } from "../skeleton/IAutoMovieArticulatedRig";
import type { IAutoMovieEffector } from "./IAutoMovieEffector";
import type { IAutoMovieLinkBody } from "./IAutoMovieLinkBody";
import type { IAutoMovieSite } from "./IAutoMovieSite";

/**
 * Anything that has a pose at a film second: a person, an animal, a vehicle, a
 * fixture or a prop, described by one rig, its link bodies, its contact sites,
 * the slots others occupy and the effectors it touches the world with.
 *
 * Class-specific behaviour is data on these fields and the laws that read them;
 * no consumer branches on what kind of thing an entity is. A rigid prop is a
 * rig of one root link. Lengths are metres, authored angles degrees and masses
 * kilograms, in the entity's root frame with `+Y` up and `+Z` forward. Engine
 * admission (`AutoMovieCoreEntity.admit`) owns the referential rules: unique
 * ids, a connected acyclic rig, bodies, sites and effectors on existing links,
 * slots on existing sites, and couplings without cycles.
 *
 * @template Link The entity's closed link vocabulary.
 * @template Site The entity's closed site vocabulary.
 * @todo Waits for the engine to read every body and object as one tree of links
 *   and joints. Then that one tree replaces this type.
 */
export interface IAutoMovieEntity<
  Link extends string = string,
  Site extends string = string,
> {
  /** Stable id cited by frame targets, claims and plans. */
  id: string;

  /**
   * The id of the skeleton profile its link vocabulary instantiates,
   * or null for a rig no motion is retargeted
   * onto, such as a car's or a door's.
   */
  profile: string | null;

  /** The links and the joints between them. */
  rig: IAutoMovieArticulatedRig<Link>;

  /** Link-owned geometry, including driven parts with no independent mass. */
  bodies: IAutoMovieLinkBody<Link>[];

  /** Contact frames carried by links. */
  sites: IAutoMovieSite<Link, Site>[];

  /** The sites others may occupy, with roles, capacity and load. */
  slots: IAutoMovieMotionSlot.ISlot<Site>[];

  /** The links that touch the world. */
  effectors: IAutoMovieEffector<Link>[];
}

/** Companion types of {@link IAutoMovieEntity}. */
export namespace IAutoMovieEntity {
  /**
   * An admitted entity ready to pose: its links, sites and effectors in the
   * world for any pose, as a pure function of the pose.
   */
  export interface IPrepared<
    Link extends string = string,
    Site extends string = string,
  > {
    /** The admitted entity. */
    entity: IAutoMovieEntity<Link, Site>;

    /**
     * The entity's frames at a pose.
     *
     * @param pose The root placement and joint values.
     * @returns Every link's, site's and effector's world frame.
     * @throws {RangeError} For a joint value outside its limit, a value given
     *   to a link of another joint type, or a coupled joint set without a
     *   reversible coupling.
     */
    pose(pose: IAutoMovieMotionPose<Link>): IPosed<Link, Site>;

    /**
     * Some links' frames at a pose, without the rest of the entity.
     *
     * Each frame is the one `pose` gives that link. Only the requested links
     * and their ancestors are composed, and no site or effector is placed, so a
     * caller that reads a few links of a large rig at many seconds pays for
     * those alone. Every travel is resolved and checked, as couplings tie them;
     * a rotation is checked only on a composed link.
     *
     * @param only The links to read.
     * @returns The reader of a pose (the root placement and joint values): the
     *   requested links' and their ancestors' world frames.
     * @throws {RangeError} For a requested link the rig lacks; the reader
     *   throws as `pose` does.
     */
    links?(
      only: readonly Link[],
    ): (
      pose: IAutoMovieMotionPose<Link>,
    ) => Readonly<Partial<Record<Link, IAutoMovieRigidTransform>>>;

    /**
     * Read the terminal frame of contiguous spherical links under their
     * unchanged parent frame from {@link links}, with default travel.
     * Unsupported paths return `undefined` for ordinary pose evaluation.
     */
    prepareSphericalPath?(
      parent: Link,
      links: readonly Link[],
    ):
      | ((
          frame: IAutoMovieRigidTransform,
          rotations: readonly (IAutoMovieQuaternion | undefined)[],
        ) => IAutoMovieRigidTransform)
      | undefined;
  }

  /** An entity's world frames at one pose. */
  export interface IPosed<
    Link extends string = string,
    Site extends string = string,
  > {
    /** Each link's world frame, metres. */
    links: Readonly<Record<Link, IAutoMovieRigidTransform>>;

    /** Each site's world frame, metres, `+Y` out of the contact. */
    sites: Readonly<Record<Site, IAutoMovieRigidTransform>>;

    /** Each effector's contact frame in the world, by effector id. */
    effectors: Readonly<Record<string, IAutoMovieRigidTransform>>;
  }
}
