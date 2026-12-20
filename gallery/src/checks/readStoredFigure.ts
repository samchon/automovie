import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import type { AutoMovieHumanoidBone, IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * Name the stored joint that carries a canonical bone.
 *
 * Human's canonical toes start at the first hallux joint, and the displayed rig
 * stores that joint under its own name (`humanCanonicalProfileBuild`).
 */
export function storedJointName(bone: string): string {
  return bone.replace(/Toes$/u, "HalluxProximal");
}

/**
 * Find the canonical bone a stored joint carries.
 *
 * @param joint A joint name in a figure's stored order.
 * @returns The bone, or undefined for a joint only the display has.
 */
export function canonicalBoneOf(joint: string): AutoMovieHumanoidBone | undefined {
  const bone: string = joint.replace(/HalluxProximal$/u, "Toes");
  return Object.hasOwn(AutoMovieGeometryBoneIndex, bone) ? bone as AutoMovieHumanoidBone : undefined;
}

/**
 * Bring one stored figure placement into the world frame that props and
 * performances use, by undoing the display's exchange of X and Z
 * (`humanCanonicalBodyPrepareDisplay`). Stored props need no conversion.
 */
export function storedFigureToWorld(
  { position, rotation }: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  return {
    position: { x: position.z, y: position.y, z: position.x },
    rotation: { x: -rotation.z, y: -rotation.y, z: -rotation.x, w: rotation.w },
  };
}
