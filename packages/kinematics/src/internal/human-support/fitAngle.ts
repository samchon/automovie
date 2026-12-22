import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanFitGoals as Goals,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";

/**
 * Bend the joint at a stated angle's vertex until the angle is as stated.
 *
 * One arm of the angle turns with the joint about one axis, so the cosine of the
 * angle is `a + b cos t + c sin t` of the turn `t`, and the nearer of its two
 * solutions is taken. An angle outside of what the arms can form goes as near as
 * it can.
 *
 * @param joints The posture, by bone.
 * @returns The joint's new pose, or `undefined` where a landmark is not on the rig
 *   or no joint parts the arms.
 */
export function fitAngle(
  rig: IRig, joints: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieJointPose>, { points, degrees }: Goals.IAngle,
): IAutoMovieJointPose | undefined {
  function resolve(changed?: IAutoMovieJointPose): IAutoMovieResolvedBones {
    const all: Map<AutoMovieHumanoidBone, IAutoMovieJointPose> = new Map(joints);
    if (changed) all.set(changed.bone, changed);
    return rig.resolve!({ skeleton: rig.skeleton!.id, root: null, joints: [...all.values()] });
  }
  const bones: IAutoMovieResolvedBones = resolve();
  function place(landmark: Goals.Landmark): IAutoMovieVector3 | undefined {
    let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const { bone, point } of landmark) {
      const carrier: IAutoMovieResolvedBone | null | undefined = bones[Index[bone]];
      if (!carrier) return undefined;
      sum = V.add(sum, point ? Rigid.preparePoint(Rigid.bone(carrier))(point) : carrier.worldPosition);
    }
    return V.scale(sum, 1 / landmark.length);
  }
  function carries(hinge: AutoMovieHumanoidBone, landmark: Goals.Landmark): boolean {
    return landmark.every(({ bone }): boolean => {
      let link: AutoMovieHumanoidBone | null = bone;
      while (link && link !== hinge) link = rig.parents.get(link) ?? null;
      return link === hinge;
    });
  }
  const [a, vertex, c] = points;
  const from: IAutoMovieVector3 | undefined = place(a), middle: IAutoMovieVector3 | undefined = place(vertex);
  const to: IAutoMovieVector3 | undefined = place(c);
  if (!from || !middle || !to) return undefined;
  let hinge: AutoMovieHumanoidBone | undefined;
  let nearest: number = Infinity;
  for (const bone of rig.parents.keys()) {
    const link: IAutoMovieResolvedBone | null | undefined = bones[Index[bone]];
    if (!link || carries(bone, a) === carries(bone, c)) continue;
    const distance: number = V.distance(link.worldPosition, middle);
    if (distance < nearest) [hinge, nearest] = [bone, distance];
  }
  if (!hinge) return undefined;

  const joint: IAutoMovieJointPose = joints.get(hinge) ?? { bone: hinge, flexion: 0, abduction: 0, twist: 0 };
  const flexion: number = joint.flexion ?? 0;
  const turned: IAutoMovieQuaternion = Q.multiply(resolve({ ...joint, flexion: flexion + 90 })[Index[hinge]]!.worldRotation,
    Q.inverse(bones[Index[hinge]]!.worldRotation));
  const axis: IAutoMovieVector3 = V.normalize(V.scale(turned, turned.w < 0 ? -1 : 1));
  const moves: boolean = carries(hinge, c);
  const still: IAutoMovieVector3 = V.normalize(V.subtract(moves ? from : to, middle));
  const arm: IAutoMovieVector3 = V.normalize(V.subtract(moves ? to : from, middle));
  const along: IAutoMovieVector3 = V.scale(axis, V.dot(arm, axis));
  const across: IAutoMovieVector3 = V.subtract(arm, along);
  const [base, cosine, sine]: readonly [number, number, number] =
    [V.dot(still, along), V.dot(still, across), V.dot(still, V.cross(axis, across))];
  const swing: number = Math.hypot(cosine, sine);
  if (swing === 0) return undefined;
  const current: number = Math.acos(Math3.clamp(base + cosine, -1, 1)) / Q.DEG2RAD;
  const wanted: number = degrees.type === "exact" ? degrees.value : Math3.clamp(current, degrees.minimum, degrees.maximum);
  if (wanted === current) return joint;
  const half: number = Math.acos(Math3.clamp((Math.cos(wanted * Q.DEG2RAD) - base) / swing, -1, 1)) / Q.DEG2RAD;
  const top: number = Math.atan2(sine, cosine) / Q.DEG2RAD;
  const [one, other]: readonly number[] = [top - half, top + half].map(Math3.shortestDegrees);
  return { ...joint, flexion: flexion + (Math.abs(one!) <= Math.abs(other!) ? one! : other!) };
}
