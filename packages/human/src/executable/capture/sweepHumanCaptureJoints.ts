import { AutoMovieGeometryJointRomOperations } from "@automovie/geometry";
import type {
  AutoMovieClinicalAxis,
  IAutoMovieAngleRange,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";
import { AutoMovieHumanoidJointAxes } from "../../rom/AutoMovieHumanoidJointAxes";

/**
 * Take every joint of a skeleton to its limits and midpoints, one joint and
 * one clinical axis at a time, for the whole-body inspection (#5118).
 *
 * Sample each constrained axis at both limits and halfway from neutral to
 * each limit. If zero lies outside the interval, use the midpoint of the
 * interval instead. Omit zero and repeated angles. The
 * ranges are the skeleton's own. Where a ball joint's swing and twist stop one
 * axis short of its range, the last whole degree they admit is the limit. Hold the joint's other axes at clinical zero
 * by an explicit `0` wherever their range admits it, because a `null` leaves
 * a rest offset such as an A-pose arm's abduction in place. Append the pelvis and paired left
 * joints after the original sweep to keep historical seek times stable.
 * A reflected rig can have asymmetric limits and different skin weights.
 *
 * @param skeleton The prepared skeleton whose constraints bound the sweep.
 * @returns One entry per joint, axis and angle, named
 *   `<bone>.<axis><degrees>`, in each group’s bone order.
 */
export function sweepHumanCaptureJoints(
  skeleton: Pick<IAutoMovieSkeleton, "bones">,
): IHumanCapturePoseEntry[] {
  const names: Set<string> = new Set(
    skeleton.bones.map((bone: IAutoMovieBone): string => bone.bone),
  );
  const entries: IHumanCapturePoseEntry[] = [];
  const added: IHumanCapturePoseEntry[] = [];
  for (const bone of skeleton.bones) {
    if (bone.constraint === null) continue;
    const supplemental: boolean = bone.bone === "hips" || (
      bone.bone.startsWith("left") &&
      names.has(`right${bone.bone.slice("left".length)}`)
    );
    const scan: AutoMovieGeometryJointRomOperations.IRomScan = AutoMovieGeometryJointRomOperations.prepareScanBoneRom(
      bone, bone.constraint, AutoMovieHumanoidJointAxes[bone.bone],
    );
    for (const axis of [
      "flexion",
      "abduction",
      "twist",
    ] satisfies AutoMovieClinicalAxis[]) {
      const range: IAutoMovieAngleRange | null = bone.constraint[axis];
      if (range === null) continue;
      const held = (other: AutoMovieClinicalAxis): number | null => {
        const range: IAutoMovieAngleRange | null = bone.constraint![other];
        return range !== null && range.min <= 0 && range.max >= 0 ? 0 : null;
      };
      const turned = (angle: number): IAutoMovieJointPose => ({
        bone: bone.bone,
        flexion: axis === "flexion" ? angle : held("flexion"),
        abduction: axis === "abduction" ? angle : held("abduction"),
        twist: axis === "twist" ? angle : held("twist"),
      });
      const reach = (end: number): number => {
        let angle: number = end;
        while (angle !== 0) {
          let admitted: boolean = true;
          scan(turned(angle), (): void => {
            admitted = false;
          });
          if (admitted) return angle;
          angle = Math.sign(angle) * (Math.ceil(Math.abs(angle)) - 1);
        }
        return 0;
      };
      const [min, max]: [number, number] = [reach(range.min), reach(range.max)];
      const samples: number[] =
        range.min > 0 || range.max < 0
          ? [min, (min + max) / 2, max]
          : [min, min / 2, max / 2, max];
      const angles: number[] = samples.filter(
        (angle: number, index: number, all: number[]): boolean =>
          angle !== 0 && all.indexOf(angle) === index,
      );
      for (const angle of angles)
        (supplemental ? added : entries).push({
          ...(supplemental ? { supplemental } : {}),
          name: `${bone.bone}.${axis}${angle}`,
          joints: [turned(angle)],
        });
    }
  }
  return [...entries, ...added];
}
