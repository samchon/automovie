import type { IAutoMovieTransform } from "../geometry/IAutoMovieTransform";
import type { IAutoMovieJointPose } from "./IAutoMovieJointPose";
import type { IAutoMovieEntry } from "../core/IAutoMovieEntry";

/**
 * An independently prepared rigid tree in its owner's closed bone vocabulary.
 *
 * @template Bone The rig's semantic bone names.
 */
export interface IAutoMovieArticulatedRigReader<Bone extends string> {
  /** Parent-first semantic bone names, frozen independently of the input. */
  readonly bones: readonly Bone[];

  /**
   * Compute fresh world rigid transforms; absent joints are neutral.
   *
   * Spherical joints read `joints`, one-degree-of-freedom joints read
   * `travels`. A coupled joint takes the value its coupling gives from its
   * leader; it may be named in `travels` only when its coupling is reversible,
   * and then its leader is derived from it. Every value, given or derived, must
   * lie within its joint's limit.
   *
   * @param joints Spherical links' clinical degree coordinates; null axes mean
   *   neutral.
   * @param root Optional finite rigid model-space placement with unit scale.
   * @param travels One-degree-of-freedom links' values: degrees for revolute
   *   and continuous joints, metres for prismatic ones; absent means zero.
   * @param only The links a caller reads; absent, every link. Only these and
   *   their ancestors are composed, each to the same frame a full read gives,
   *   and only their spherical values are checked against their limits.
   * @returns A fresh list, parent first, of independently owned world transforms: every link,
   *   or with `only` the requested links and their ancestors.
   * @throws {RangeError} For unknown names, a value given to a link of another
   *   joint type, a value outside its limit, a coupled joint named without a
   *   reversible coupling, conflicting leader and follower values, a non-rigid
   *   root or a derived world frame that finite binary64 rigid data cannot
   *   represent.
   */
  read(
    joints?: readonly IAutoMovieEntry<Bone, Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist">>[],
    root?: IAutoMovieTransform,
    travels?: readonly IAutoMovieEntry<Bone, number>[],
    only?: readonly Bone[],
  ): readonly IAutoMovieEntry<Bone, IAutoMovieTransform>[];
}
