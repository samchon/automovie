import type { IAutoMovieMotionHumanEnsemble } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HumanMotionRefusals } from "../../human-refusal-diagnostics/HumanMotionRefusals";

/** Resolve each group once and reject ambiguous or unknown member references. */
export function groupMembers(
  members: readonly IAutoMovieMotionHumanEnsemble.IMember[],
  authored: readonly IAutoMovieMotionHumanEnsemble.IGroup[],
): ReadonlyMap<number, readonly IAutoMovieMotionHumanEnsemble.IMember[]> {
  const assigned: Map<number, readonly IAutoMovieMotionHumanEnsemble.IMember[]> = new Map();
  const findings: HumanMotionRefusals.IFinding[] = [];
  for (const [group, { members: indices }] of authored.entries()) {
    const placed: IAutoMovieMotionHumanEnsemble.IMember[] = [];
    for (const index of indices) {
      const member: IAutoMovieMotionHumanEnsemble.IMember | undefined = members[index];
      if (member === undefined || assigned.has(index)) {
        findings.push({
          refusal: new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `groups[${group}].members`,
            value: index,
            reason: "each index must name one unique member of the ensemble",
            fix: "assign each member to at most one group",
          }),
        });
        continue;
      }
      placed.push(member);
      assigned.set(index, placed);
    }
    if (indices.length < 2)
      findings.push({
        refusal: new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `groups[${group}].members`,
          value: indices.length,
          feasible: { kind: "range", minimum: 2, maximum: members.length, unit: "members" },
          reason: "a walking group needs two or more members",
          fix: "give each walking group at least two distinct members",
        }),
      });
  }
  if (findings.length !== 0) throw new HumanMotionRefusals(findings);
  return assigned;
}
