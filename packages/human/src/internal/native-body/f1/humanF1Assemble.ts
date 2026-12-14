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
 */
export function humanF1Assemble(
  pose?: IAutoMovieHumanF1Placement.IPose,
  chain?: readonly IAutoMovieHumanSegmentJoint[],
): IAutoMovieHumanF1.IAssembly {
  return humanF1Resolve(pose, chain, true);
}
