import { IAutoMovieModel } from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";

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
      AutoMovieEngineMath.overflowsBinary64(step) ||
      AutoMovieEngineMath.overflowsBinary64(reach)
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
    else if (part.geometry.type === "mesh" && part.geometry.mesh.skin !== null)
      for (const joint of part.geometry.mesh.skin.joints)
        reach = Math.max(reach, resolve(joint));
  }
  return reach;
}
