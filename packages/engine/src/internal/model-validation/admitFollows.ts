import {
  IAutoMovieAffordance,
  type IAutoMovieAffordanceCoupling,
  type IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { AutoMovieEngineAffordanceArticulation } from "../../validation/AutoMovieEngineAffordanceArticulation";
import { AutoMovieEngineAffordanceValidation } from "../../validation/AutoMovieEngineAffordanceValidation";
import type { IEndpointDomain } from "../affordance-admission/IEndpointDomain";

/*
 * The kinds whose travel moves parts and riding affordances.
 */

/**
 * Admit one follower's coupling, its invertibility when requested, and its
 * acyclic follows chain.
 * Parameter follower: The affordance that declares `follows`.
 * Parameter byId: The model's affordances by id.
 * Parameter fp: The path of its `follows`.
 * Parameter collector: The caller's collector.
 */
export function admitFollows(
  follower: IAutoMovieAffordance,
  byId: ReadonlyMap<string, IAutoMovieAffordance>,
  fp: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const follows: IAutoMovieAffordanceCoupling = follower.follows!;
  if (!AutoMovieEngineAffordanceArticulation.KINDS.includes(follower.kind)) {
    collector.push(
      "type",
      fp,
      `a "${follower.kind}" affordance does not travel and cannot follow another`,
      follows,
    );
    return;
  }
  const leader: IAutoMovieAffordance | undefined = byId.get(follows.id);
  if (
    leader === undefined ||
    follows.id === follower.id ||
    !AutoMovieEngineAffordanceArticulation.KINDS.includes(leader.kind)
  ) {
    collector.push(
      "type",
      `${fp}.id`,
      `follows "${follows.id}" does not resolve to another articulation of the model`,
      follows.id,
    );
    return;
  }

  // One rule, with a table's leader travels rising over the leader's whole range.
  const lead: IEndpointDomain = AutoMovieEngineAffordanceValidation.affordanceTravelRange(
    leader,
  );
  const own: IEndpointDomain = AutoMovieEngineAffordanceValidation.affordanceTravelRange(
    follower,
  );
  if (
    follows.reversible === true &&
    AutoMovieEngineAffordanceValidation.affordanceLeadingTravel(follows, follows.table?.[0]?.follower ?? 0) === null
  )
    collector.push(
      "range",
      `${fp}.reversible`,
      "a reversible coupling needs a nonzero ratio or strictly monotone table outputs",
      follows,
    );
  const outputs: number[] = [];
  if (follows.type === "ratio") {
    // A ratio on an endless leader gives an endless travel unless it is zero.
    if (lead.minimum === null || lead.maximum === null) {
      if (follows.ratio !== 0 && (own.minimum !== null || own.maximum !== null))
        collector.push(
          "range",
          `${fp}.ratio`,
          `"${leader.id}" turns without limit, so a ratio of ${follows.ratio} drives "${follower.id}" past its range`,
          follows.ratio,
        );
      if (follows.ratio === 0) outputs.push(0);
    } else {
      const first: number = follows.ratio * lead.minimum;
      const last: number = follows.ratio * lead.maximum;
      if (Math.abs(first) === Infinity || Math.abs(last) === Infinity)
        collector.push(
          "range",
          `${fp}.ratio`,
          `a ratio of ${follows.ratio} cannot drive "${follower.id}" across "${leader.id}"'s range without overflowing binary64`,
          follows.ratio,
        );
      else outputs.push(first, last);
    }
  } else {
    const table: IAutoMovieAffordanceCoupling.IPoint[] = follows.table;
    let ordered: boolean = table.length >= 2;
    table.forEach(
      (
        { leader: input }: IAutoMovieAffordanceCoupling.IPoint,
        k: number,
      ): void => {
        if (k > 0 && input <= table[k - 1]!.leader) {
          ordered = false;
          collector.push(
            "range",
            `${fp}.table[${k}].leader`,
            `a follows table's leader travels must strictly increase, but ${input} follows ${table[k - 1]!.leader}`,
            input,
          );
        }
      },
    );
    if (!ordered) {
      if (table.length < 2)
        collector.push(
          "range",
          `${fp}.table`,
          `a follows table needs at least two rows, but had ${table.length}`,
          table.length,
        );
      return;
    }
    if (
      lead.minimum === null ||
      lead.maximum === null ||
      table[0]!.leader > lead.minimum ||
      table[table.length - 1]!.leader < lead.maximum
    ) {
      collector.push(
        "range",
        `${fp}.table`,
        `a follows table runs from ${table[0]!.leader} to ${table[table.length - 1]!.leader}, short of "${leader.id}"'s range ${lead.minimum ?? "unbounded"} to ${lead.maximum ?? "unbounded"}`,
        table,
      );
      return;
    }

    // Linear between rows, so the travels it gives are extreme at rows inside the leader's range or at the range's ends.
    outputs.push(
      AutoMovieEngineAffordanceValidation.affordanceFollowedTravel(
        follows,
        lead.minimum,
      ),
      AutoMovieEngineAffordanceValidation.affordanceFollowedTravel(
        follows,
        lead.maximum,
      ),
    );
    for (const { leader: input, follower: output } of table)
      if (input > lead.minimum && input < lead.maximum) outputs.push(output);
  }
  for (const output of outputs)
    if (
      (own.minimum !== null && output < own.minimum) ||
      (own.maximum !== null && output > own.maximum)
    ) {
      collector.push(
        "range",
        fp,
        `follows "${leader.id}" drives "${follower.id}" to ${output}, outside its range ${own.minimum ?? "unbounded"} to ${own.maximum ?? "unbounded"}`,
        output,
      );
      break;
    }

  // Travel dependencies form their own DAG; spatial parentage is checked above.
  const seen: Set<string> = new Set();
  const stack: IAutoMovieAffordance[] = [leader];
  while (stack.length > 0) {
    const at: IAutoMovieAffordance = stack.pop()!;
    if (at.id === follower.id) {
      collector.push(
        "type",
        `${fp}.id`,
        `the follows chain from "${follower.id}" returns to itself`,
        follows.id,
      );
      return;
    }
    if (seen.has(at.id)) continue;
    seen.add(at.id);
    for (const next of [at.follows?.id]) {
      const found: IAutoMovieAffordance | undefined =
        next === undefined ? undefined : byId.get(next);
      if (found !== undefined) stack.push(found);
    }
  }
}
