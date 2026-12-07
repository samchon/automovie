import type {
  IAutoMovieHumanF1,
  IAutoMovieHumanF1Placement,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { humanF1Resolve } from "./humanF1Resolve";

/**
 * Place every family of the figure at a pose: each family's path, `up` and
 * relief directions are read from the re-based table through the chain of
 * segment frames (`AutoMovieHumanF1Placement.place`), and its section table
 * is carried untouched. Where the pose changes a path's joint angles its
 * turns keep their set-backs, its stations are mapped and its chart takes its
 * joints' twist (`AutoMovieHumanConicPose`). With neither pose nor chain
 * supplied, every family is its stored module number for number. A twin is
 * not placed: it is the reflection of its placed side in the median plane, as
 * before.
 *
 * Custom inputs preserve the fixed bilateral figure plane z=0 through the
 * central pelvis/thorax/head frames, their paths/datums and the pose. The
 * existing world reflection, fan and fill definitions do not support an
 * arbitrary global rigid transform. This is a producer premise, not a claim
 * established by checking only the root or the logical topology.
 *
 * @param pose One rotation per joint by segment name; a joint it leaves
 *   undefined keeps its reference rotation.
 * @param chain Complete, unique stored name/parent topology with changed
 *   offsets/reference rotations under the fixed-figure-frame premise; absent,
 *   the stored chain.
 * @evidence contracts/development/implementation.md#principled-implementation Composes one invocation chain and poses each stored source family through those same frames, retaining its original family and actual station map for every downstream consumer.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One place closure records original and resolved identities together; constructionFrom consumes the returned complete assembly without another placement.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Topology admission refuses missing, additional, duplicate or reparented joints before frame composition. It does not certify the fixed bilateral frame. Missing original identities and station maps are refused; anatomical tables and priors remain f1-specific.
 * @evidence contracts/development/common.md#meaningful-documentation States logical-chain premises, reference default, actual transport and the original versus resolved family distinction.
 * @evidence contracts/development/implementation.md#efficient-algorithms One frame composition and one placement per family retain the existing costs; two invocation maps have one entry per original family.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Every root, descendant datum and source consumer shares the same prepared frames and station maps; the unposed stored chain reuses its exact reference frames.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returned closures retain the invocation's bounded family maps and frames, released with the assembly and its readers; original source records are borrowed immutably.
 */
export function humanF1Assemble(
  pose?: IAutoMovieHumanF1Placement.IPose,
  chain?: readonly IAutoMovieHumanSegmentJoint[],
): IAutoMovieHumanF1.IAssembly {
  return humanF1Resolve(pose, chain, true);
}
