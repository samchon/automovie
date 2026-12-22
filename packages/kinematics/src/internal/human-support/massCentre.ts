import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";

/**
 * Read the mass and its centre in the root's frame.
 *
 * @param of The bones that count. All of them when absent.
 * @returns `null` for a body without measured masses.
 */
export function massCentre(
  rig: IRig, bones: IAutoMovieResolvedBones, of?: (bone: AutoMovieHumanoidBone) => boolean,
): { mass: number; centre: IAutoMovieVector3 } | null {
  let mass: number = 0;
  let moment: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const segment of (rig.segments ?? rig.profile)?.segments ?? []) {
    const name = segment.bone as AutoMovieHumanoidBone;
    const bone: IAutoMovieResolvedBone | null | undefined = bones[Index[name]];
    if (!bone || (of && !of(name))) continue;
    mass += segment.mass;
    moment = V.addScaled(moment, Rigid.preparePoint(Rigid.bone(bone))(segment.centerOfMass), segment.mass);
  }
  return mass > 0 ? { mass, centre: V.scale(moment, 1 / mass) } : null;
}
