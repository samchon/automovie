import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * Resolves glTF joint names through the supported humanoid aliases.
 *
 * Ignores case, separators and the Mixamo prefix. Supports Blender, Mixamo,
 * VRM-style names and Unreal spine chains. Hands map as single slots.
 */
export function humanoidBoneOfName(
  name: string,
): AutoMovieHumanoidBone | undefined {
  return HUMANOID_ALIASES.get(
    name
      .toLowerCase()
      .replace(/^mixamorig:?/u, "")
      .replace(/[\s_.:|-]/gu, ""),
  );
}

const HUMANOID_ALIASES: ReadonlyMap<string, AutoMovieHumanoidBone> = new Map<
  string,
  AutoMovieHumanoidBone
>([
  ["hips", "hips"],
  ["pelvis", "hips"],
  ["spine", "spine"],
  ["spine01", "spine"],
  ["spine1", "chest"],
  ["chest", "chest"],
  ["spine02", "chest"],
  ["spine2", "upperChest"],
  ["spine03", "upperChest"],
  ["upperchest", "upperChest"],
  ["neck", "neck"],
  ["head", "head"],
  ["leftshoulder", "leftShoulder"],
  ["leftclavicle", "leftShoulder"],
  ["leftarm", "leftUpperArm"],
  ["leftupperarm", "leftUpperArm"],
  ["leftforearm", "leftLowerArm"],
  ["leftlowerarm", "leftLowerArm"],
  ["lefthand", "leftHand"],
  ["rightshoulder", "rightShoulder"],
  ["rightclavicle", "rightShoulder"],
  ["rightarm", "rightUpperArm"],
  ["rightupperarm", "rightUpperArm"],
  ["rightforearm", "rightLowerArm"],
  ["rightlowerarm", "rightLowerArm"],
  ["righthand", "rightHand"],
  ["leftupleg", "leftUpperLeg"],
  ["leftupperleg", "leftUpperLeg"],
  ["leftleg", "leftLowerLeg"],
  ["leftlowerleg", "leftLowerLeg"],
  ["leftfoot", "leftFoot"],
  ["lefttoebase", "leftToes"],
  ["lefttoes", "leftToes"],
  ["rightupleg", "rightUpperLeg"],
  ["rightupperleg", "rightUpperLeg"],
  ["rightleg", "rightLowerLeg"],
  ["rightlowerleg", "rightLowerLeg"],
  ["rightfoot", "rightFoot"],
  ["righttoebase", "rightToes"],
  ["righttoes", "rightToes"],
]);
