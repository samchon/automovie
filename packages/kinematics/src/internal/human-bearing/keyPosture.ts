import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBearing as Bearing,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";

/**
 * The limbs of a borne body as its key describes them.
 *
 * Legs that straddle open until the knees pass both sides of the bearer: the
 * wider of its chest and its thighs, and the thigh of the borne body beside it.
 *
 * @returns The joints, null where a straddle lacks the measures of either body.
 */
export function keyPosture(key: Bearing.ICoupleKey, borne: IRig, bearer: IRig): ReadonlyMap<Bone, IAutoMovieJointPose> | null {
  const [hip, knee] = key.legs;
  let spread: number = key.legs[2];
  if (key.straddles) {
    const thigh = borne.measures?.get("thigh"), girth = borne.measures?.get("thighRadius"), half = borne.measures?.get("hipHalfWidth");
    const chest = bearer.measures?.get("chestBreadth"), hips = bearer.measures?.get("hipHalfWidth"), leg = bearer.measures?.get("thighRadius");
    if (thigh === undefined || girth === undefined || half === undefined ||
        chest === undefined || hips === undefined || leg === undefined) return null;
    const open: number = Math.max(chest / 2, hips + leg) + girth - half;
    spread = Math.max(spread, Math.asin(Math.min(1, Math.max(0, open / thigh))) / Q.DEG2RAD);
  }
  const joints = new Map<Bone, IAutoMovieJointPose>();
  function set(bone: Bone, flexion: number, abduction: number): void {
    if (borne.parents.has(bone)) joints.set(bone, { bone, flexion, abduction, twist: 0 });
  }
  for (const [i, side] of (["left", "right"] as const).entries()) {
    set(`${side}UpperLeg`, hip, spread);
    set(`${side}LowerLeg`, knee, 0);
    const [forward, raised, elbow] = key.arms?.[i] ?? [0, 0, 0];
    set(`${side}UpperArm`, forward, raised);
    set(`${side}LowerArm`, elbow, 0);
  }
  return joints;
}
