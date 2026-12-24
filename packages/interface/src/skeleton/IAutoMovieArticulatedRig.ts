import type { IAutoMovieJoint } from "../entity/IAutoMovieJoint";
import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";

/**
 * A rigid articulated tree in its owner's bone vocabulary: links joined by
 * typed joints, for any entity such as a person, a horse, a car or a door.
 *
 * Each link names its parent, its parent-local rest transform and the joint
 * that moves it from rest. Links are rigid with unit scales; the representation
 * describes no deforming skin. A supplied model or rig states its links here, and
 * the compiler makes the rig that a staging moves from them.
 *
 * @template Bone The owner's closed bone vocabulary.
 */
export interface IAutoMovieArticulatedRig<Bone extends string = string> {
  /** Stable rig identity, independent of a particular posed sample. */
  id: string;

  /**
   * Nonempty unique links, one connected parent-null root, in any order.
   *
   * @minItems 1
   */
  bones: IAutoMovieArticulatedRig.IBone<Bone>[];
}

/** Named shapes of `IAutoMovieArticulatedRig`. */
export namespace IAutoMovieArticulatedRig {
  /** One link of the rig. */
  export interface IBone<Bone extends string = string> {
    /** Semantic link name from the owner's vocabulary. */
    bone: Bone;

    /** Parent link, or null for the sole root. */
    parent: Bone | null;

    /**
     * Parent-local rigid transform at a zero joint value; all three scales must
     * be one.
     */
    rest: IAutoMovieTransform;

    /**
     * The joint moving the link from its rest. A `null` range of a spherical
     * joint holds that axis; a `free` limit is unbounded.
     */
    joint: IAutoMovieJoint;
  }
}
