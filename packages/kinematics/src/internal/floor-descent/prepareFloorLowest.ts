import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";
import type { IFloorBearing } from "./IFloorBearing";
import { bearsWeight } from "./bearsWeight";

/** The rounded points of one bone's solids, in the bone. */
interface ISolid {
  bone: AutoMovieHumanoidBone;
  points: readonly { centre: IAutoMovieVector3; radius: number }[];
}

/**
 * Prepare the lowest height of the parts that rest on the floor by their own surface.
 *
 * A shin bears with its lower leg. The trunk bears with everything but the arms
 * and the legs that bear below the knee, since limbs are led to their places.
 *
 * @returns A reader of the height below the root for one attitude, or `null` where
 *   the rig has no solid for the bearing parts.
 */
export function prepareFloorLowest(
  rig: IRig, bearings: readonly IFloorBearing[], turning: boolean,
): ((bones: IAutoMovieResolvedBones, rotation: IAutoMovieQuaternion) => number) | null {
  const parts: ReadonlySet<string> = new Set(bearings.map(({ part }: IFloorBearing): string => part));
  const trunk: boolean = turning || bearings.some(({ part }: IFloorBearing): boolean => bearsWeight(part) && !part.endsWith("LowerLeg"));
  function bears(bone: AutoMovieHumanoidBone): boolean {
    for (const side of ["left", "right"] as const) {
      if (!bone.startsWith(side)) continue;
      if (bone === `${side}UpperLeg` || bone === `${side}Shoulder`) return trunk;
      if (bone === `${side}LowerLeg`) return parts.has(bone) || (trunk && !parts.has(`${side}Foot`));
      if (bone === `${side}Foot` || bone === `${side}Toes`)
        return trunk && !parts.has(`${side}LowerLeg`) && !parts.has(`${side}Foot`);
      return bone.endsWith("Eye") && trunk;
    }
    return trunk;
  }
  const solids: ISolid[] = [];
  for (const { bone, shapes } of (rig.geometry ?? rig.segments ?? rig.profile)?.segments ?? []) {
    const name = bone as AutoMovieHumanoidBone;
    if (!shapes.length || !bears(name)) continue;
    solids.push({ bone: name, points: shapes.flatMap((shape) => {
      const { points, radius } = Physics.modelSolidCore(shape);
      return points.map((centre: IAutoMovieVector3) => ({ centre, radius }));
    }) });
  }
  if (!solids.length) return null;
  return (bones: IAutoMovieResolvedBones, rotation: IAutoMovieQuaternion): number => {
    let low: number = Infinity;
    for (const { bone, points } of solids) {
      const link: IAutoMovieResolvedBone | null | undefined = bones[Index[bone]];
      if (!link) continue;
      const place: (point: IAutoMovieVector3) => IAutoMovieVector3 = Rigid.preparePoint(Rigid.bone(link));
      for (const { centre, radius } of points) low = Math.min(low, Q.rotateVectorY(rotation, place(centre)) - radius);
    }
    return low;
  };
}
