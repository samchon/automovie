import type { IAutoMovieJoint } from "../entity/IAutoMovieJoint";
import type { IAutoMovieTransform } from "../geometry/IAutoMovieTransform";

/**
 * A rigid articulated tree in its owner's bone vocabulary: links joined by
 * typed joints, for any entity, a person, a horse, a car or a door.
 *
 * This representation is independent of normalized humanoid slots. Each link
 * names its parent, its parent-local rest transform and the joint that moves it
 * from that rest (`IAutoMovieJoint`): fixed, revolute, continuous, prismatic or
 * spherical, with its limit and any coupling to another joint of the same rig.
 * The root link's rest and joint place it relative to the root placement a
 * reader is given. It describes rigid links, with unit scales, rather than a
 * deforming skin or a claim that a limit reconstructs an animal's anatomy.
 *
 * @template Bone The owner's closed bone vocabulary.
 */
export interface IAutoMovieArticulatedRig<Bone extends string = string> {
  /** Stable rig identity, independent of a particular posed sample. */
  id: string;

  /** Nonempty unique links, one connected parent-null root, in any order. */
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
     * The joint that moves the link from its rest. A spherical joint's clinical
     * limit with a null axis makes that axis immobile; a `free` limit leaves it
     * unbounded, which is how an unmeasured limit is stated.
     */
    joint: IAutoMovieJoint;
  }
}
