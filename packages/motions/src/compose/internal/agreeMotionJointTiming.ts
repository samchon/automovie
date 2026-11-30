import type { IAutoMovieMotionJointTiming } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Agree a mutual act's phase timing from every role's needs
 * (`IAutoMovieMotionJointTiming`): phase by phase, the longest need of the
 * roles, the first phase ending where the latest role's own set-out second plus
 * its need falls. This is the time synchronization of a multi-joint trajectory:
 * each joint's minimum time is a candidate, the largest is taken and the others
 * are retimed to arrive with it (ruckig 14c9814,
 * `include/ruckig/calculator_target.hpp`, `synchronize`), applied segment by
 * segment with the agreed duration written back for every joint (MoveIt 2
 * 5399d29, `moveit_core/trajectory_processing/src/ruckig_traj_smoothing.cpp`,
 * `setWayPointDurationFromPrevious`). One closed form, no iteration.
 *
 * The act's one phase order merges the roles' lists: a phase only one role
 * names follows the last phase before it in that role's list.
 * Parameter roles: Each role's subject, set-out second and needs; at least
 * one.
 * Returns: The agreed timing.
 * A `parameter` refusal on `needs` for a need that is negative or not finite,
 * or for phases two roles list in different orders (or one role twice).
 */
export function agreeMotionJointTiming(
  roles: readonly agreeMotionJointTiming.IRole[],
): IAutoMovieMotionJointTiming {
  const order: string[] = [];
  for (const role of roles) {
    // The place in the merged order of this role's last phase.
    let last: number = -1;
    for (const need of role.needs) {
      if (!Number.isFinite(need.least) || need.least < 0)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "needs",
          value: need.least,
          feasible: { kind: "range", minimum: 0, maximum: null, unit: "s" },
          reason: `${role.subject} needs ${need.least} s for the phase "${need.name}", and a phase cannot take a negative or unbounded time`,
          fix: "state each phase's least length as a finite number of seconds, 0 or more",
        });
      const found: number = order.indexOf(need.name);
      if (found === -1) {
        order.splice(last + 1, 0, need.name);
        ++last;
      } else if (found <= last)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "needs",
          value: role.needs.map(
            (n: IAutoMovieMotionJointTiming.INeed): string => n.name,
          ),
          feasible: { kind: "alternatives", values: [...order] },
          reason: `${role.subject} lists the phase "${need.name}" out of the order its partners agree on (${order.join(", ")}), or twice`,
          fix: "list every role's phases in the act's one order, each once",
        });
      else last = found;
    }
  }
  function least(role: agreeMotionJointTiming.IRole, name: string): number {
    return (
      role.needs.find(
        (n: IAutoMovieMotionJointTiming.INeed): boolean => n.name === name,
      )?.least ?? 0
    );
  }
  const earliest: number = Math.min(
    ...roles.map((r: agreeMotionJointTiming.IRole): number => r.start),
  );
  const phases: IAutoMovieMotionJointTiming.IPhase[] = [];
  let end: number = earliest;
  order.forEach((name: string, k: number): void => {
    const from: number = end;
    end =
      k === 0
        ? Math.max(
            ...roles.map(
              (r: agreeMotionJointTiming.IRole): number =>
                r.start + least(r, name),
            ),
          )
        : end +
          Math.max(
            ...roles.map((r: agreeMotionJointTiming.IRole): number =>
              least(r, name),
            ),
          );
    phases.push({ name, from, to: end });
  });
  return {
    phases,
    starts: Object.fromEntries(
      roles.map((r: agreeMotionJointTiming.IRole): [string, number] => [
        r.subject,
        r.start,
      ]),
    ),
  };
}

export namespace agreeMotionJointTiming {
  /*
   * One role's part in the agreement.
   */
  export interface IRole {
    /*
     * The performer's subject id.
     */
    subject: string;

    /*
     * The film second the role sets out, seconds.
     */
    start: number;

    /*
     * Its least length of each phase, seconds, in the act's phase order.
     */
    needs: readonly IAutoMovieMotionJointTiming.INeed[];
  }
}
