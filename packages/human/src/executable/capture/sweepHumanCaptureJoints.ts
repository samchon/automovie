import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type { IAutoMovieRigPose, IAutoMovieSkinRig } from "@automovie/interface";

import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";
import { listHumanClinicalJoints } from "./listHumanClinicalJoints";

/**
 * Take every joint of a person to its limits and midpoints, one joint and
 * one clinical axis at a time, for the whole-body inspection (#5118).
 *
 * Sample each axis that has a range at both limits and halfway from neutral to
 * each limit. If zero lies outside the interval, use the midpoint of the
 * interval instead. Omit zero and repeated angles. The
 * ranges are the person's own. Where the other angles or the border of a ball stop one
 * axis short of its range, the last whole degree they admit is the limit. Hold the joint's other axes at clinical zero
 * by an explicit `0` wherever their range admits it, because an angle that is left out stays at
 * rest, such as the abduction of an arm that is bound in an A-pose. Both sides are swept, for
 * their limits and skin weights can differ.
 *
 * @param skin The rig of the prepared skin, whose ranges bound the sweep.
 * @returns One entry per joint, axis and angle, named
 *   `<bone>.<axis><degrees>`, in the order of the joints.
 */
export function sweepHumanCaptureJoints(
  skin: Pick<IAutoMovieSkinRig, "rig" | "readings">,
): IHumanCapturePoseEntry[] {
  const rig: AutoMovieGeometryRigPoseOperations.INumberedRig = AutoMovieGeometryRigPoseOperations.numberRig(skin.rig);
  const entries: IHumanCapturePoseEntry[] = [];
  for (const { bone, axes, state } of listHumanClinicalJoints(skin))
    for (const { id, least, most } of axes) {
      const others: readonly (readonly [string, number])[] = axes.flatMap((other) =>
        other.id !== id && other.least <= 0 && other.most >= 0 ? [[other.id, 0]] : []);
      const turned = (angle: number): readonly IAutoMovieRigPose.IValue[] =>
        state({ ...Object.fromEntries(others), [id]: angle });
      const reach = (end: number): number => {
        let angle: number = end;
        while (angle !== 0 && !admits(rig, turned(angle)))
          angle = Math.sign(angle) * (Math.ceil(Math.abs(angle)) - 1);
        return angle;
      };
      const [from, to]: [number, number] = [reach(least), reach(most)];
      const samples: number[] =
        least > 0 || most < 0
          ? [from, (from + to) / 2, to]
          : [from, from / 2, to / 2, to];
      const angles: number[] = samples.filter(
        (angle: number, index: number, all: number[]): boolean =>
          angle !== 0 && all.indexOf(angle) === index,
      );
      for (const angle of angles)
        entries.push({ name: `${bone}.${id}${angle}`, values: turned(angle) });
    }
  return entries;
}

function admits(rig: AutoMovieGeometryRigPoseOperations.INumberedRig, values: readonly IAutoMovieRigPose.IValue[]): boolean {
  return AutoMovieGeometryRigPoseOperations.checkRigPose(rig, { values }).every((fault) =>
    fault.reason !== "root" && fault.taken !== null && Math.abs(fault.value - fault.taken) <= ROUNDING);
}

/** What the way from clinical angles to the coordinates of a ball may lose, degrees. */
const ROUNDING: number = 1e-6;
