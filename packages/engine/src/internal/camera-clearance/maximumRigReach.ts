import {
  AutoMovieHumanoidBone,
  IAutoMovieModel,
  IAutoMovieSkinRollHelper,
} from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";

/**
 * Longest root-to-bone translation sum over the bones geometry rides.
 */
export function maximumRigReach(model: IAutoMovieModel): number {
  const skeleton: IAutoMovieModel["skeleton"] = model.skeleton;
  if (skeleton === null) return 0;
  const skeletonId: string = skeleton.id;
  type Bone = (typeof skeleton.bones)[number];
  const bones: Map<Bone["bone"], Bone> = new Map(
    skeleton.bones.map((bone: Bone): [Bone["bone"], Bone] => [bone.bone, bone]),
  );
  const reaches: Map<Bone["bone"], number> = new Map();
  function resolve(name: Bone["bone"]): number {
    const cached: number | undefined = reaches.get(name);
    if (cached !== undefined) return cached;
    const bone: Bone = bones.get(name)!;
    const step: number = Math.hypot(
      bone.rest.translation.x,
      bone.rest.translation.y,
      bone.rest.translation.z,
    );
    const reach: number =
      step + (bone.parent === null ? 0 : resolve(bone.parent));
    if (
      overflowsBinary64(step) ||
      overflowsBinary64(reach)
    )
      throw new Error(
        `camera clearance rig "${skeletonId}" chain to bone "${name}" overflows`,
      );
    reaches.set(name, reach);
    return reach;
  }
  let reach: number = 0;
  for (const part of model.parts) {
    if (part.attachedBone !== null)
      reach = Math.max(reach, resolve(part.attachedBone));
    else if (part.geometry.type === "mesh" && part.geometry.mesh.skin !== null) {
      const helpers: Map<string, IAutoMovieSkinRollHelper> = new Map(
        (part.geometry.mesh.skin.rollHelpers ?? []).map(
          (helper: IAutoMovieSkinRollHelper): [string, IAutoMovieSkinRollHelper] => [
            helper.name,
            helper,
          ],
        ),
      );
      for (const joint of part.geometry.mesh.skin.joints) {
        const helper: IAutoMovieSkinRollHelper | undefined = helpers.get(joint);
        if (helper !== undefined) {
          const step: number = Math.hypot(
            helper.rest.translation.x,
            helper.rest.translation.y,
            helper.rest.translation.z,
          );
          const helperReach: number = step + resolve(helper.parent);
          if (overflowsBinary64(step) || overflowsBinary64(helperReach))
            throw new Error(
              `camera clearance rig "${skeletonId}" chain to bone "${joint}" overflows`,
            );
          reach = Math.max(reach, helperReach);
        } else reach = Math.max(reach, resolve(joint as AutoMovieHumanoidBone));
      }
    }
  }
  return reach;
}
