import type { IAutoMovieMotionHumanEnsemble } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Resolve each group once and reject ambiguous or unknown member references. */
export function groupMembers(
  members: readonly IAutoMovieMotionHumanEnsemble.IMember[],
  authored: readonly IAutoMovieMotionHumanEnsemble.IGroup[],
): ReadonlyMap<number, readonly IAutoMovieMotionHumanEnsemble.IMember[]> {
  const assigned: Map<number, readonly IAutoMovieMotionHumanEnsemble.IMember[]> = new Map();
  for (const [group, { members: indices }] of authored.entries()) {
    const placed: IAutoMovieMotionHumanEnsemble.IMember[] = [];
    for (const index of indices) {
      const member: IAutoMovieMotionHumanEnsemble.IMember | undefined = members[index];
      if (member === undefined || assigned.has(index))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `groups[${group}].members`,
          value: index,
          reason: "each index must name one unique member of the ensemble",
          fix: "assign each member to at most one group",
        });
      placed.push(member);
      assigned.set(index, placed);
    }
    if (placed.length < 2)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `groups[${group}].members`,
        value: placed.length,
        feasible: { kind: "range", minimum: 2, maximum: members.length, unit: "members" },
        reason: "a walking group needs two or more members",
        fix: "give each walking group at least two distinct members",
      });
  }
  return assigned;
}
