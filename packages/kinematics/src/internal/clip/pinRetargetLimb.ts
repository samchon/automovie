import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareLimbIK } from "../limb-ik/prepareLimbIK";
import type { IRetargetRig } from "./IRetargetRig";

// ozz-animation 744eb9d samples/foot_ik/sample_foot_ik.cc:349-380.
// Keep the entry bend plane and apply both corrections in world coordinates.
export function pinRetargetLimb(
  rig: IRetargetRig,
  target: IAutoMovieSkeleton,
  pose: IAutoMoviePose,
  tip: Bone,
  point: IAutoMovieVector3,
  tolerance: number,
): number {
  const frames: ReturnType<IRetargetRig["frames"]> = rig.frames(pose);
  const end: IAutoMovieRigidTransform | undefined = frames.get(tip);
  const middle: IAutoMovieBone | undefined = target.bones.find((b) =>
    b.bone === target.bones.find((item) => item.bone === tip)?.parent);
  const first: IAutoMovieBone | undefined = target.bones.find((b) => b.bone === middle?.parent);
  if (!end || !middle || !first) return Infinity;
  const distance: number = V.distance(point, end.position);
  if (distance <= tolerance) return distance;
  const a: IAutoMovieRigidTransform = frames.get(first.bone)!;
  const b: IAutoMovieRigidTransform = frames.get(middle.bone)!;
  const upper: IAutoMovieVector3 = V.subtract(b.position, a.position);
  const solver: ReturnType<typeof prepareLimbIK> = prepareLimbIK(upper, V.subtract(end.position, b.position));
  if (!solver.success) return distance;
  const solved: ReturnType<typeof solver.solve> = solver.solve({
    point: V.subtract(point, a.position), pole: upper, twistRadians: 0, weight: 1,
  });
  if (!solved.success) return distance;
  function replace(item: IAutoMovieBone, current: IAutoMovieRigidTransform, correction: IAutoMovieQuaternion): void {
    const parent: IAutoMovieQuaternion = item.parent === null ? pose.root?.rotation ?? Q.identity()
      : frames.get(item.parent)!.rotation;
    const base: IAutoMovieQuaternion = Q.multiply(parent, item.rest.rotation);
    const relative: IAutoMovieQuaternion = Q.multiply(Q.inverse(base), Q.multiply(correction, current.rotation));
    const next: IAutoMovieJointPose = rig.joint(item.bone, relative);
    const i: number = pose.joints.findIndex((joint) => joint.bone === item.bone);
    if (i < 0) pose.joints.push(next);
    else pose.joints[i] = next;
  }
  replace(middle, b, solved.lower);
  replace(first, a, solved.upper);
  return V.distance(rig.frames(pose).get(tip)!.position, point);
}
