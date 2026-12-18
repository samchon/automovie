import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanFormationTrajectory,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionSpacingAdvancing,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { half as humanCrowdHalf } from "../../../gait-admission/human-crowd/half";
import { refuseHumanMotion } from "../../../human-refusal-diagnostics/refuseHumanMotion";
import { GROUP_LINE_TOLERANCE } from "./GROUP_LINE_TOLERANCE";
import { prepareGroupDesiredSpeed } from "./prepareGroupDesiredSpeed";

/**
 * Plan a line that steps up: the head leaves for the exit at `start` and each
 * other member steps into the place ahead once the one ahead has walked and the
 * wait is over, each at their own desired speed, all facing the exit.
 *
 * The same law as `aae68a6b2c` `groupQueue` with `humanQueueMarks`, modeled on
 * gdx-ai `6726e34`, `fma/BoundedSlotAssignmentStrategy.java`: the members stand
 * head first on one level, straight line toward the exit, and each pair of
 * neighbours clears their summed shoulder half breadths both where they stand
 * and where they stand after the release.
 *
 * @param spacing The line, its release read in film seconds.
 * @param performer The performer a subject names, if any.
 * @returns Each member's way as a trajectory frame by subject, or the line's
 *   finding.
 */
export function planAdvancingGroup(
  spacing: Omit<IAutoMovieMotionSpacingAdvancing, "start"> & {
    readonly start: number;
  },
  performer: (subject: string) => IAutoMovieMotionHumanPerformer | undefined,
): IAutoMovieResult<
  ReadonlyMap<string, IAutoMovieMotionHumanFormationTrajectory>,
  IAutoMovieMotionError,
  null
> {
  const members: IAutoMovieMotionHumanPerformer[] = [];
  for (const { subject } of spacing.members) {
    const found: IAutoMovieMotionHumanPerformer | undefined =
      performer(subject);
    if (found === undefined || members.includes(found))
      return refuseHumanMotion({
        kind: "participant",
        performer: subject,
        axis: "group.spacing.members",
        value: subject,
        reason:
          found === undefined
            ? `the line names ${subject}, who is not a performer of this performance`
            : `the line names ${subject} twice`,
        fix: "name each performer of the line once, head first",
      });
    members.push(found);
  }
  const head: IAutoMovieMotionHumanPerformer | undefined = members[0];
  if (head === undefined)
    return refuseHumanMotion({
      kind: "participant",
      axis: "group.spacing.members",
      value: 0,
      reason: "a line that steps up needs at least one person",
      fix: "give the line a head",
    });
  const delay: number = spacing.delay ?? 0;
  if (!(delay >= 0))
    return refuseHumanMotion({
      kind: "parameter",
      axis: "group.spacing.delay",
      value: delay,
      feasible: { kind: "range", minimum: 0, maximum: null, unit: "s" },
      reason: "each member's wait must be nonnegative seconds",
      fix: "give a wait of zero seconds or more",
    });
  const origin: IAutoMovieVector3 = head.at;
  const exit: IAutoMovieVector3 = spacing.exit;
  const dx: number = exit.x - origin.x;
  const dz: number = exit.z - origin.z;
  const distance: number = Math.hypot(dx, dz);
  if (
    !(distance > GROUP_LINE_TOLERANCE) ||
    !(Math.abs(exit.y - origin.y) <= GROUP_LINE_TOLERANCE)
  )
    return refuseHumanMotion({
      kind: "parameter",
      performer: head.subject,
      axis: "group.spacing.exit",
      value: exit,
      reason: "the head needs an exit apart from where they stand, on their floor level",
      fix: "place the exit ahead of the head on the line",
    });
  // Project once so the marks before and after the release share one axis.
  const x: number = dx / distance;
  const z: number = dz / distance;
  const marks: number[] = [];
  for (const member of members) {
    const ox: number = member.at.x - origin.x;
    const oz: number = member.at.z - origin.z;
    if (
      !(Math.abs(member.at.y - origin.y) <= GROUP_LINE_TOLERANCE) ||
      !(Math.abs(ox * z - oz * x) <= GROUP_LINE_TOLERANCE)
    )
      return refuseHumanMotion({
        kind: "participant",
        performer: member.subject,
        axis: "group.spacing.members",
        value: member.at,
        reason: "every member needs to stand on the head's level, on the line from the head to the exit",
        fix: "place this performer on the line",
      });
    marks.push(ox * x + oz * z);
  }
  // A different pair fills each gap after the release, so check both layouts.
  for (let rank: number = 1; rank < members.length; ++rank) {
    const ahead: IAutoMovieMotionHumanPerformer = members[rank - 1]!;
    const member: IAutoMovieMotionHumanPerformer = members[rank]!;
    const before: number = marks[rank - 1]! - marks[rank]!;
    const after: number =
      (rank === 1 ? distance : marks[rank - 2]!) - marks[rank - 1]!;
    const minimum: number = humanCrowdHalf(ahead) + humanCrowdHalf(member);
    if (!(Math.min(before, after) >= minimum))
      return refuseHumanMotion({
        kind: "participant",
        performer: member.subject,
        axis: "group.spacing.members",
        value: { ahead: ahead.subject, before, after, minimum },
        reason: "the line must stand head first and clear the summed shoulder half breadths at both marks",
        fix: "order the line head first and set the places, the exit included, farther apart",
      });
  }
  const heading: number = (Math.atan2(x, z) * 180) / Math.PI;
  const desired: ReturnType<typeof prepareGroupDesiredSpeed> =
    prepareGroupDesiredSpeed(spacing.pace);
  const ways: Map<string, IAutoMovieMotionHumanFormationTrajectory> = new Map();
  let time: number = spacing.start;
  members.forEach((member: IAutoMovieMotionHumanPerformer, rank: number): void => {
    const from: IAutoMovieVector3 = member.at;
    const to: IAutoMovieVector3 = members[rank - 1]?.at ?? exit;
    const arrive: number =
      time + ((marks[rank - 1] ?? distance) - marks[rank]!) / desired(member);
    const sample = (
      at: IAutoMovieVector3,
      t: number,
    ): IAutoMovieMotionHumanFormation.ISample => ({
      time: t,
      x: at.x,
      y: at.y,
      z: at.z,
      heading,
    });
    ways.set(member.subject, {
      kind: "trajectory",
      samples: [
        ...(time > spacing.start ? [sample(from, spacing.start)] : []),
        sample(from, time),
        sample(to, arrive),
      ],
    });
    time = arrive + delay;
  });
  return { success: true, value: ways };
}
