import type {
  AutoMovieClinicalAxis,
  IAutoMovieAngleRange,
  IAutoMovieBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";

/**
 * Take every joint of a skeleton to its limits and midpoints, one joint and
 * one clinical axis at a time, as #5118's whole-body comparison with
 * Luna requires.
 *
 * Sample each constrained axis at both limits and halfway from neutral to
 * each limit. If zero lies outside the interval, use the midpoint of the
 * interval instead. Omit zero and repeated angles. The
 * ranges are the skeleton's own. Hold the joint's other axes at clinical zero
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
    for (const axis of [
      "flexion",
      "abduction",
      "twist",
    ] satisfies AutoMovieClinicalAxis[]) {
      const range: IAutoMovieAngleRange | null = bone.constraint[axis];
      if (range === null) continue;
      const samples: number[] =
        range.min > 0 || range.max < 0
          ? [range.min, (range.min + range.max) / 2, range.max]
          : [range.min, range.min / 2, range.max / 2, range.max];
      const angles: number[] = samples.filter(
        (angle: number, index: number, all: number[]): boolean =>
          angle !== 0 && all.indexOf(angle) === index,
      );
      const held = (other: AutoMovieClinicalAxis): number | null => {
        const range: IAutoMovieAngleRange | null = bone.constraint![other];
        return range !== null && range.min <= 0 && range.max >= 0 ? 0 : null;
      };
      for (const angle of angles)
        (supplemental ? added : entries).push({
          ...(supplemental ? { supplemental } : {}),
          name: `${bone.bone}.${axis}${angle}`,
          joints: [
            {
              bone: bone.bone,
              flexion: axis === "flexion" ? angle : held("flexion"),
              abduction: axis === "abduction" ? angle : held("abduction"),
              twist: axis === "twist" ? angle : held("twist"),
            },
          ],
        });
    }
  }
  return [...entries, ...added];
}
