import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";

/**
 * A place on a link by which a body touches the world.
 *
 * The rig reading makes it an end of the staged rig and a point site, under the
 * same id. What touches is told by this frame and the shapes of the link.
 */
export interface IAutoMovieEffector<Link extends string = string> {
  /** The effector's id, unique within the entity. */
  id: string;

  /** The link that carries it. */
  link: Link;

  /** The contact frame in the link's frame, `+Y` out of the contact. */
  contact: IAutoMovieRigidTransform;

  /**
   * The links an IK solve may move to place it, root-most first and ending at
   * `link`. It is empty for an effector no solve places, such as a road wheel.
   */
  chain: Link[];

  /** The joint a gait folds at mid-swing, such as a carpus or hock. */
  swingFold?: IAutoMovieEffector.ISwingFold<Link>;
}

/** Folds of chains with unlocked spherical joints. */
export namespace IAutoMovieEffector {
  /** A fold in a chain of four or five unlocked spherical joints. */
  export interface ISwingFold<Link extends string = string> {
    /**
     * The next-to-last link, such as the cannon below a carpus or hock, whose
     * joint folds about its flexion axis. A clinical flexion range on it,
     * which must hold the rest, caps the fold.
     */
    link: Link;

    /** Multiply the gait's fold in degrees by this sign along local flexion. */
    direction: 1 | -1;
  }
}
