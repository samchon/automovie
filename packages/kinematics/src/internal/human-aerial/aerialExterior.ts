import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointPose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";

interface IExterior {
  readonly bones: IAutoMovieResolvedBones;
  /** Balls whose hull is the body's outside, in the root's axes. */
  readonly balls: readonly { readonly bone: Bone; readonly point: Vector; readonly radius: number }[];
}

/** Pose the measured outside of a body, or null without its measures. */
export function aerialExterior(rig: IRig, joints: readonly IAutoMovieJointPose[]): IExterior | null {
  const { geometry, resolve, skeleton } = rig;
  if (!geometry || !resolve || !skeleton) return null;
  const bones = resolve({ skeleton: skeleton.id, root: null, joints: [...joints] });
  const names = new Map<string, Bone>(skeleton.bones.map(({ bone }) => [bone, bone]));
  const balls = geometry.segments.flatMap(({ bone: name, shapes }) => {
    const bone = names.get(name);
    const posed = bone && bones[Index[bone]];
    if (!posed) return [];
    const place = Rigid.preparePoint(Rigid.bone(posed));
    return shapes.flatMap((shape) => {
      const { points, radius } = Physics.modelSolidCore(shape);
      return points.map((point) => ({ bone, point: place(point), radius }));
    });
  });
  return { bones, balls };
}
