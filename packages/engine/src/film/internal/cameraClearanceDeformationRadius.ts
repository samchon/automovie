import { IAutoMovieModel } from "@automovie/interface";
import type { IAutoMovieCameraClearanceDeformationRadius } from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { maximumRigReach } from "./maximumRigReach";
import { originRadius } from "./originRadius";

/**
 * A pose-independent radius about a model's origin that contains its supplied
 * portable part geometry in any pose of its rig, in model-space metres.
 * External bytes and renderer-only deformation are outside this bound.
 *
 * `extent` is the model's rest-pose box from {@link computeModelRestExtent}. A
 * rest point `p` bound at a joint whose root-to-joint chain length is `c`
 * lies at most `|p| + c` from that joint; after any joint rotations the joint
 * stays within `c` of the root, so the posed point stays within `|p| + 2c` of
 * the origin. Non-negative normalized skin weights blend such bounded
 * positions convexly, so the same radius holds skinned vertices as well as
 * parts rigidly attached to a bone. `c` is the longest chain that reaches a
 * bone some part rides or some skin influences; bone rest scale is ignored
 * because neither engine forward kinematics nor the viewer applies it. A
 * model with no skeleton answers the farthest rest corner alone.
 *
 * The caller must have validated the model with `validateModel`, which
 * guarantees closed parent links and skin joint names that exist. Throws an
 * `Error` naming the rig or model when an otherwise finite chain or radius
 * overflows to infinity.
 */
export function cameraClearanceDeformationRadius(
  model: IAutoMovieModel,
  extent: IAutoMovieCameraClearanceDeformationRadius.IExtent,
): number {
  const doubled: number = 2 * maximumRigReach(model);
  const radius: number = originRadius(extent) + doubled;
  if (
    AutoMovieEngineMath.overflowsBinary64(doubled) ||
    AutoMovieEngineMath.overflowsBinary64(radius)
  )
    throw new Error(
      `camera clearance deformation radius for model "${model.id}" overflows`,
    );
  return radius;
}
