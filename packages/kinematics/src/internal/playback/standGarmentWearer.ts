import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { rigsOf } from "../performance/retainedRigs";

/**
 * Read the bone frames, in the wearer's own frame, of the stance that a dressing fits
 * its layers in. The body of the performance may enter in any other pose.
 */
export function standGarmentWearer(
  reader: IAutoMoviePerformanceReader,
  wearer: string,
  stance: readonly IAutoMovieJointPose[],
  path: (string | number)[],
): IAutoMovieResult<Map<AutoMovieHumanoidBone, Frame>, IAutoMovieCompilerFinding, null> {
  const rig = rigsOf(reader)?.get(wearer);
  const bones = rig?.skeleton && rig.resolve?.({ skeleton: rig.skeleton.id, root: null, joints: [...stance] });
  if (!bones) return motionFailure("motion.soft", "reference", wearer, "a wearer with an articulated skeleton",
    "The dressing's stance cannot be taken by this wearer.", [...path, "wearer"]);
  const frames: Map<AutoMovieHumanoidBone, Frame> = new Map();
  for (const row of bones) if (row) frames.set(row.bone, Rigid.bone(row));
  return { success: true, value: frames };
}
