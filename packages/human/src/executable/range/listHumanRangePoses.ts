import {
  AutoMovieGeometryRandom,
  AutoMovieGeometryRigOperations,
} from "@automovie/geometry";
import type {
  AutoMovieClinicalAxis,
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieClampPose,
  IAutoMovieJointPose,
  IAutoMovieRandom,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IHumanCapturePoseEntry } from "../capture/IHumanCapturePoseEntry";
import { AutoMovieHumanoidJointAxes } from "../../rom/AutoMovieHumanoidJointAxes";

/**
 * List poses that cover the allowed range of some joints: each axis at both ends,
 * each corner of a joint's ranges, then mixtures of all the joints.
 *
 * A mixture puts every axis at an end in two of five draws and evenly between
 * the ends otherwise, because skin fails at the ends first. The joint's own clamp
 * brings each pose back to what the skeleton allows. A bone that the skeleton
 * lacks or that has no range is left out.
 *
 * @param skeleton The prepared rig, whose constraints bound the poses.
 * @param bones The joints that move together.
 * @param mixtures The number of mixtures. The same number gives the same poses.
 */
export function listHumanRangePoses(
  skeleton: IAutoMovieSkeleton,
  bones: readonly AutoMovieHumanoidBone[],
  mixtures: number,
): IHumanCapturePoseEntry[] {
  const clamp: IAutoMovieClampPose.IJoints =
    AutoMovieGeometryRigOperations.prepareClampJointToSkeleton(skeleton, AutoMovieHumanoidJointAxes);
  const joints: IRangedJoint[] = bones.flatMap((bone): IRangedJoint[] => {
    const constraint = skeleton.bones.find((one) => one.bone === bone)?.constraint;
    if (!constraint) return [];
    const ranges: IRangedJoint["ranges"] = AXES.flatMap((axis) => {
      const range: IAutoMovieAngleRange | null = constraint[axis];
      return range !== null && range.max > range.min ? [{ axis, ...range }] : [];
    });
    return ranges.length > 0 ? [{ bone, ranges }] : [];
  });
  /** Clamp one joint at the angle that each of its axes is given. */
  function stand(
    { bone, ranges }: IRangedJoint,
    angle: (range: IRangedJoint["ranges"][number], index: number) => number,
  ): IAutoMovieJointPose {
    const pose: IAutoMovieJointPose = { bone, flexion: null, abduction: null, twist: null };
    ranges.forEach((range, index): void => { pose[range.axis] = angle(range, index); });
    return clamp(pose);
  }
  const entries: IHumanCapturePoseEntry[] = [];
  for (const joint of joints) {
    for (const { axis } of joint.ranges)
      for (const end of ["min", "max"] as const)
        entries.push({
          name: `${joint.bone}.${axis}.${end}`,
          joints: [stand(joint, (range) =>
            range.axis === axis ? range[end] : Math.min(range.max, Math.max(range.min, 0)))],
        });
    if (joint.ranges.length > 1)
      for (let corner = 0; corner < 2 ** joint.ranges.length; ++corner)
        entries.push({
          name: `${joint.bone}.corner${corner}`,
          joints: [stand(joint, (range, index) => ((corner >> index) & 1 ? range.max : range.min))],
        });
  }
  const random: IAutoMovieRandom = AutoMovieGeometryRandom.createRandom(
    AutoMovieGeometryRandom.deriveSeed("range", ...joints.map(({ bone }) => bone)),
  );
  let drawn: number = 0;
  for (let mixture = 0; mixture < mixtures; ++mixture)
    entries.push({
      name: `mixture${mixture}`,
      joints: joints.map((joint) => stand(joint, ({ min, max }) => {
        const share: number = (random.float(drawn++) - END) / (1 - 2 * END);
        return min + (max - min) * Math.min(1, Math.max(0, share));
      })),
    });
  return entries;
}

/** A joint with the axes that it can turn about. */
interface IRangedJoint {
  bone: AutoMovieHumanoidBone;
  ranges: (IAutoMovieAngleRange & { axis: AutoMovieClinicalAxis })[];
}

const AXES: readonly AutoMovieClinicalAxis[] = ["flexion", "abduction", "twist"];

/** The share of draws that lie at each end of an axis. */
const END: number = 0.2;
