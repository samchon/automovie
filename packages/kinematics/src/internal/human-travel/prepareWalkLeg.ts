import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { supportSocket } from "../human-support/supportSocket";
import type { IRig } from "../performance/retainedRigs";
import type { IWalkLeg } from "./IWalkLeg";

/** Measure a standing leg, null where it does not stand on its foot. */
export function prepareWalkLeg(
  rig: IRig,
  bones: IAutoMovieResolvedBones,
  side: AutoMovieHumanSide,
): IWalkLeg | null {
  const hip = bones[Index[`${side}UpperLeg`]]?.worldPosition;
  const knee = bones[Index[`${side}LowerLeg`]]?.worldPosition;
  const ankle = bones[Index[`${side}Foot`]]?.worldPosition;
  if (
    !hip ||
    !knee ||
    !ankle ||
    !(hip.y > knee.y &&
    knee.y > ankle.y &&
    ankle.y > 0)
  )
    return null;
  const thigh: number = V.distance(hip, knee), shank: number = V.distance(knee, ankle);
  const suffix = side === "left" ? "Left" : "Right";
  return {
    hip,
    ankle,
    thigh,
    shank,
    pole: { ...hip, z: hip.z + thigh },
    reach: thigh + shank,
    minimum: Math.abs(thigh - shank),
    heel: supportSocket(rig, bones, `${side}Foot`, `heel${suffix}`)?.position,
    ball: supportSocket(rig, bones, `${side}Foot`, `ball${suffix}`)?.position,
  };
}
