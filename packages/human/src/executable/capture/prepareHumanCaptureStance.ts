import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieJointPose,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { HumanCaptureStance } from "./HumanCaptureStance";

/**
 * Stand one person in a stance, by the ranges of the person's own joints.
 *
 * A row that names both sides reads the range of each side. A joint that the
 * body lacks or that has no range stays out, and an axis without a range at rest.
 */
export function prepareHumanCaptureStance(
  skeleton: Pick<IAutoMovieSkeleton, "bones">,
): (stance: HumanCaptureStance) => IAutoMovieJointPose[] {
  const constraints: ReadonlyMap<string, IAutoMovieSkeleton["bones"][number]["constraint"]> = new Map(
    skeleton.bones.map(({ bone, constraint }) => [bone, constraint]),
  );
  return (stance: HumanCaptureStance): IAutoMovieJointPose[] => Object.entries(stance).flatMap(
    ([name, [flexion = null, abduction = null, twist = null] = [null]]): IAutoMovieJointPose[] =>
      (constraints.has(name) ? [name] : [`left${name}`, `right${name}`]).flatMap((bone): IAutoMovieJointPose[] => {
        const constraint = constraints.get(bone);
        return constraint ? [{
          bone: bone as AutoMovieHumanoidBone,
          flexion: angleOf(constraint.flexion, flexion),
          abduction: angleOf(constraint.abduction, abduction),
          twist: angleOf(constraint.twist, twist),
        }] : [];
      }),
  );
}

/** Degrees at a share of a range. Zero is the angle of the range nearest to clinical zero. */
function angleOf(range: IAutoMovieAngleRange | null, share: number | null): number | null {
  if (range === null || share === null) return null;
  const zero: number = Math.min(range.max, Math.max(range.min, 0));
  return zero + Math.abs(share) * ((share < 0 ? range.min : range.max) - zero);
}
