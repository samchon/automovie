import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { rigsOf } from "../performance/retainedRigs";
import type { IFittedGarmentLayer } from "./IFittedGarmentLayer";
import { garmentWearerLeft } from "./garmentWearerLeft";

/**
 * Read the bone frames, in the wearer's own frame, of the stance that a dressing fits
 * its layers in. The body of the performance may enter in any other pose.
 *
 * A dressing without a stance fits its layers on the skin at bind rest. No joint angles
 * give that posture, because the angles of a skeleton count from its straightened limbs,
 * so the skin states the frames itself.
 */
export function standGarmentWearer(
  reader: IAutoMoviePerformanceReader,
  wearer: string,
  { layer: { stance }, joints, frames: bound }: Pick<IFittedGarmentLayer, "layer" | "joints" | "frames">,
  path: (string | number)[],
): IAutoMovieResult<Map<AutoMovieHumanoidBone, Frame>, IAutoMovieCompilerFinding, null> {
  const rig = rigsOf(reader)?.get(wearer);
  const bones = rig?.skeleton &&
    rig.resolve?.({ skeleton: rig.skeleton.id, root: null, joints: [...stance] });
  if (!bones) return motionFailure("motion.soft", "reference", wearer, "a wearer with an articulated skeleton",
    "The dressing's stance cannot be taken by this wearer.", [...path, "wearer"]);
  const { x, z } = garmentWearerLeft(joints);
  const place = Rigid.prepareCompose({
    position: { x: 0, y: 0, z: 0 },
    rotation: M.quaternionFromBasis(
      { x, y: 0, z: -z },
      { x: 0, y: 1, z: 0 },
      { x: z, y: 0, z: x },
    ),
  });
  const frames: Map<AutoMovieHumanoidBone, Frame> = new Map();
  for (const row of bones) {
    if (!row) continue;
    const frame: Frame | undefined = bound ? bound[row.bone] : Rigid.bone(row);
    if (!frame) return motionFailure("motion.soft", "reference", row.bone, "a bone of the skin that the dressing fits",
      "The fitted skin has no such bone.", [...path, "wearer"]);
    frames.set(row.bone, bound ? place(frame) : frame);
  }
  return { success: true, value: frames };
}
