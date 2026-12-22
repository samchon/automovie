import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanLimb,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";
import { BODY_LIMBS } from "./BODY_LIMBS";

/**
 * The world attitude of a limb's end where the limb reaches as posed and its end
 * joint and lower segment are not turned at all: a hand in line with its forearm,
 * the forearm between palm up and palm down.
 */
export function easedAttitude(rig: IRig, subject: Reader.ISubject, limb: AutoMovieHumanLimb): IAutoMovieQuaternion {
  const [, lower, end] = BODY_LIMBS[limb];
  const { pose } = subject.motion!;
  const bones = rig.resolve!({ ...pose, joints: pose.joints.flatMap((joint) =>
    joint.bone === end ? [] : [joint.bone === lower ? { ...joint, twist: 0 } : joint]) });
  return Q.multiply(subject.root.rotation, Rigid.bone(bones[Index[end]]!).rotation);
}
