import { AutoMovieCoreMotionProfile } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionJointTiming,
  IAutoMovieResult,
} from "@automovie/interface";

import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import type { IAgreeMotionJointTimingRole } from "./IAgreeMotionJointTimingRole";

/**
 * Agree a mutual act's phase timing from every role's needs
 * (`IAutoMovieMotionJointTiming`): phase by phase, the longest need of the
 * roles, the first phase ending where the latest role's own set-out second plus
 * its need falls. This is the time synchronization of a multi-joint trajectory:
 * each joint's minimum time and the right ends of its blocked intervals are
 * candidates, the first one no joint blocks is taken and the others are retimed
 * to arrive with it (`AutoMovieCoreMotionProfile.synchronize`, from ruckig
 * 14c9814), applied segment by segment with the agreed duration written back
 * for every joint (MoveIt 2 5399d29,
 * `moveit_core/trajectory_processing/src/ruckig_traj_smoothing.cpp`,
 * `setWayPointDurationFromPrevious`). One pass, no iteration.
 *
 * The act's one phase order merges the roles' lists: a phase only one role
 * names follows the last phase before it in that role's list.
 *
 * Parameter roles: Each role's subject, set-out second and needs; at least
 * one.
 * Returns: The agreed timing.
 * A `parameter` refusal on `needs` for a negative need or a gap that ends
 * before it begins, or for phases two roles list in different orders (or one
 * role twice). A `participant` refusal on `roles` for a phase whose lengths
 * leave none that every role can take.
 */
export function agreeMotionJointTiming(
  roles: readonly IAgreeMotionJointTimingRole[],
): IAutoMovieResult<IAutoMovieMotionJointTiming, IAutoMovieMotionError, null> {
  const errors: IAutoMovieMotionError[] = [];
  const order: IPhaseNeed[] = [];
  for (let place: number = 0; place < roles.length; ++place) {
    const role: IAgreeMotionJointTimingRole = roles[place]!;
    // The place in the merged order of this role's last phase.
    let last: number = -1;
    for (const need of role.needs) {
      if (!Number.isFinite(need.least) || need.least < 0)
        errors.push(toHumanMotionError({
          performer: role.subject,
          kind: "parameter",
          axis: "needs",
          value: need.least,
          feasible: { kind: "range", minimum: 0, maximum: null, unit: "s" },
          reason: `${role.subject} needs ${need.least} s for the phase "${need.name}", and a phase cannot take a negative or unbounded time`,
          fix: "state each phase's least length as a finite number of seconds, 0 or more",
        }, role.start));
      for (const gap of need.blocked ?? [])
        if (
          !Number.isFinite(gap.left) ||
          (gap.right !== null &&
            !(Number.isFinite(gap.right) && gap.left < gap.right))
        )
          errors.push(toHumanMotionError({
            performer: role.subject,
            kind: "parameter",
            axis: "needs",
            value: [gap.left, gap.right],
            reason: `${role.subject} states a gap from ${gap.left} s to ${gap.right} s in the phase "${need.name}", and a gap must end after it begins`,
            fix: "state each gap's ends in increasing finite seconds, or a null right end where no longer length is possible",
          }, role.start));
      // The need's phase in the act's order, resolved once by its name.
      const found: number = order.findIndex(
        (phase: IPhaseNeed): boolean => phase.name === need.name,
      );
      if (found === -1) {
        order.splice(last + 1, 0, {
          name: need.name,
          needs: roles.map(
            (
              _: IAgreeMotionJointTimingRole,
              other: number,
            ): IAutoMovieMotionJointTiming.INeed | undefined =>
              other === place ? need : undefined,
          ),
        });
        ++last;
      } else if (found <= last) {
        const names: string[] = order.map(
          (phase: IPhaseNeed): string => phase.name,
        );
        errors.push(toHumanMotionError({
          performer: role.subject,
          kind: "parameter",
          axis: "needs",
          value: role.needs.map(
            (n: IAutoMovieMotionJointTiming.INeed): string => n.name,
          ),
          feasible: { kind: "alternatives", values: names },
          reason: `${role.subject} lists the phase "${need.name}" out of the order its partners agree on (${names.join(", ")}), or twice`,
          fix: "list every role's phases in the act's one order, each once",
        }, role.start));
      } else {
        order[found]!.needs[place] = need;
        last = found;
      }
    }
  }
  if (errors.length !== 0) return { success: false, value: null, errors };
  const earliest: number = Math.min(
    ...roles.map((r: IAgreeMotionJointTimingRole): number => r.start),
  );
  const phases: IAutoMovieMotionJointTiming.IPhase[] = [];
  for (const [k, { name, needs }] of order.entries()) {
    const start: number = k === 0 ? earliest : phases[k - 1]!.end;
    // The first phase is agreed in film seconds, since each role counts it
    // from its own set-out; a later phase as a length every role shares.
    const agreed: number | undefined = AutoMovieCoreMotionProfile.synchronize(
      roles.map(
        (
          role: IAgreeMotionJointTimingRole,
          place: number,
        ): AutoMovieCoreMotionProfile.IDurationDemand => {
          const from: number = k === 0 ? role.start : 0;
          const need: IAutoMovieMotionJointTiming.INeed | undefined =
            needs[place];
          return {
            least: from + (need?.least ?? 0),
            blocked: need?.blocked?.map(
              ({
                left,
                right,
              }: IAutoMovieMotionJointTiming.IBlocked): AutoMovieCoreMotionProfile.IBlockedDuration => ({
                left: from + left,
                right: right === null ? null : from + right,
              }),
            ),
          };
        },
      ),
      k === 0 ? earliest : 0,
    );
    if (agreed === undefined) {
      const place: number = needs.findIndex(
        (need: IAutoMovieMotionJointTiming.INeed | undefined): boolean =>
          need?.blocked?.some(
            (gap: IAutoMovieMotionJointTiming.IBlocked): boolean =>
              gap.right === null,
          ) === true,
      );
      const role: IAgreeMotionJointTimingRole = roles[place]!;
      return {
        success: false,
        value: null,
        errors: [
          toHumanMotionError({
            performer: role.subject,
            kind: "participant",
            axis: "roles",
            value: roles
              .filter(
                (_: IAgreeMotionJointTimingRole, i: number): boolean =>
                  needs[i] !== undefined,
              )
              .map((r: IAgreeMotionJointTimingRole): string => r.subject),
            reason: `no length of the phase "${name}" suits every role: ${roles
              .flatMap((r: IAgreeMotionJointTimingRole, i: number): string[] =>
                needs[i] === undefined
                  ? k === 0 ? [`${r.subject} sets out at ${r.start} s`] : []
                  : [describeNeed(r, needs[i], k === 0)],
              )
              .join("; ")}`,
            fix: "shorten what the slower role does in the phase, let the other role take longer, or bring the roles' set-out seconds together",
          }, role.start),
        ],
      };
    }
    phases.push({ name, start, end: k === 0 ? agreed : start + agreed });
  }
  const value: IAutoMovieMotionJointTiming = {
    phases,
    starts: Object.fromEntries(
      roles.map((r: IAgreeMotionJointTimingRole): [string, number] => [
        r.subject,
        r.start,
      ]),
    ),
  };
  return { success: true, value };
}

/**
 * One phase of the merged order: its name, and each role's need of it in the
 * roles' order, absent for a role that does not name it.
 */
interface IPhaseNeed {
  name: string;
  needs: (IAutoMovieMotionJointTiming.INeed | undefined)[];
}

/** One role's possible lengths of a phase, for a refusal's reason. */
function describeNeed(
  role: IAgreeMotionJointTimingRole,
  need: IAutoMovieMotionJointTiming.INeed,
  first: boolean,
): string {
  const gaps: string[] = (need.blocked ?? []).map(
    ({ left, right }: IAutoMovieMotionJointTiming.IBlocked): string =>
      right === null ? `at most ${left} s` : `not between ${left} s and ${right} s`,
  );
  return `${role.subject} can take ${[`at least ${need.least} s`, ...gaps].join(", ")}${first ? ` from ${role.start} s` : ""}`;
}
