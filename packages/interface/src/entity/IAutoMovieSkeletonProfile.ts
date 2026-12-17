/**
 * A closed link vocabulary with its retarget chains and reference measure: the
 * class of rig a motion is written against, after Godot's `SkeletonProfile` and
 * the retarget chains of Unreal's IK Rig.
 *
 * Entities on one profile share motions by chain retargeting: a horse's gait
 * plays on a donkey or a pony, its lengths scaled by the ratio of the reference
 * heights and its times by the square root of that ratio (dynamic similarity at
 * equal Froude number, Alexander and Jayes 1983).
 */
export interface IAutoMovieSkeletonProfile<Link extends string = string> {
  /** The profile's id, cited by `IAutoMovieEntity.profile`. */
  id: string;

  /** Every link of the vocabulary, each once. */
  links: Link[];

  /** The chains retargeting maps one to one between entities of the profile. */
  chains: IAutoMovieSkeletonProfile.IChain<Link>[];

  /**
   * The link whose rest height above the ground plane is the profile's
   * reference measure: the hips for a biped, the withers' link for a
   * quadruped.
   */
  reference: Link;
}

/** Companion types of {@link IAutoMovieSkeletonProfile}. */
export namespace IAutoMovieSkeletonProfile {
  /** One retarget chain: consecutive links from the root-most down. */
  export interface IChain<Link extends string = string> {
    /** The chain's name, unique within the profile (`leftFore`, `spine`). */
    name: string;

    /** What the chain is, for the retargeting rule it takes. */
    kind: "spine" | "neck" | "tail" | "limb" | "digit" | "mechanism";

    /**
     * Its links, root-most first, at least one.
     *
     * @minItems 1
     */
    links: Link[];

    /** The effector at its end; absent for a chain that ends in no contact. */
    effector?: string;
  }
}
