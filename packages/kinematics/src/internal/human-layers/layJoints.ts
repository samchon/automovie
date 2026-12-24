import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";

/** Turn the joints that a layer names and leave the rest of a settled pose as it is. */
export function layJoints(
  subject: Reader.ISubject,
  rig: IRig | undefined,
  laid: ReadonlyMap<Bone, IAutoMovieJointPose>,
): Reader.ISubject {
  if (!laid.size || !rig?.skeleton || !rig.resolve) return subject;
  const pose: IAutoMoviePose | undefined = subject.motion?.pose;
  const shaped: IAutoMoviePose = {
    ...(pose ?? { skeleton: rig.skeleton.id, root: null }),
    joints: [
      ...(pose?.joints ?? []).filter(({ bone }) => !laid.has(bone)),
      ...laid.values(),
    ],
  };
  return {
    ...subject,
    bones: rig.resolve(shaped),
    motion: { pose: shaped, expression: subject.motion?.expression ?? null },
  };
}
