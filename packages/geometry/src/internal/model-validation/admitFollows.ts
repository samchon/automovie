import type {
  IAutoMovieAffordance,
  IAutoMovieAffordanceCoupling,
  IAutoMovieAffordanceJoint,
  IAutoMovieAffordanceTravelRange,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { affordanceTravelRange } from "../affordance-admission/affordanceTravelRange";
import { couplingLeaders } from "../articulated-rig/couplingLeaders";
import { couplingTerms } from "../articulated-rig/couplingTerms";
import { prepareInterpolateCoupling } from "../articulated-rig/prepareInterpolateCoupling";

/**
 * Admit one follower's coupling, its invertibility when requested, and its
 * acyclic follows chains.
 * Parameter follower: The joint that declares `follows`.
 * Parameter byId: The model's affordances by id.
 * Parameter fp: The path of its `follows`.
 * Parameter collector: The caller's collector.
 */
export function admitFollows(
  follower: IAutoMovieAffordanceJoint,
  byId: ReadonlyMap<string, IAutoMovieAffordance>,
  fp: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const follows: IAutoMovieAffordanceCoupling = follower.follows!;
  const summed: boolean = follows.type === "sum";
  const terms = couplingTerms(follows);
  if (terms.length === 0)
    collector.push("type", `${fp}.terms`, `the sum that "${follower.id}" follows names no joint`, terms);
  for (const [index, term] of terms.entries()) {
    const path: string = summed ? `${fp}.terms[${index}]` : fp;
    const leader: IAutoMovieAffordanceJoint | null = named(term.id, `${path}.id`);
    const by: IAutoMovieAffordanceJoint | null = term.times === undefined ? null : named(term.times, `${path}.times`);
    if (by) admitChain(by, follower.id, byId, `${path}.times`, collector);
    if (!leader) continue;
    if (follows.reversible === true && !invertible(term))
      collector.push(
        "range",
        `${fp}.reversible`,
        "a reversible coupling needs a nonzero ratio or strictly monotone table outputs",
        follows,
      );
    // Several leaders may together ask for more than the follower's range, which a state tells.
    admitTerm(term, leader, summed ? null : follower, follower.id, path, collector);
    admitChain(leader, follower.id, byId, `${path}.id`, collector);
  }

  /** The other joint that a term names, or null where there is none, which is told. */
  function named(id: string, path: string): IAutoMovieAffordanceJoint | null {
    const joint: IAutoMovieAffordance | undefined = byId.get(id);
    if (joint?.kind !== undefined && id !== follower.id) return joint;
    collector.push("type", path, `follows "${id}" does not resolve to another articulation of the model`, id);
    return null;
  }
}

/** Whether each travel of a follower comes from one travel of its leader. */
function invertible(term: IAutoMovieAffordanceCoupling.ITerm): boolean {
  if (term.type === "ratio") return term.ratio !== 0;
  const steps: readonly number[] = term.table.slice(1).map((row, k) => Math.sign(row.follower - term.table[k]!.follower));
  return steps.length > 0 && steps[0] !== 0 && steps.every((step) => step === steps[0]);
}

/**
 * Check what one leader gives over its whole range.
 *
 * @param bound The follower, whose range has to hold it all. `null`, its range is not asked.
 */
function admitTerm(
  term: IAutoMovieAffordanceCoupling.ITerm, leader: IAutoMovieAffordanceJoint, bound: IAutoMovieAffordanceJoint | null,
  follower: string, path: string, collector: IAutoMovieViolationAppendSink,
): void {
  const lead: IAutoMovieAffordanceTravelRange.IResult = affordanceTravelRange(leader);
  const own: IAutoMovieAffordanceTravelRange.IResult = bound === null ? { minimum: null, maximum: null } : affordanceTravelRange(bound);
  const outputs: number[] = [];
  if (term.type === "ratio") {
    // A ratio on an endless leader gives an endless travel unless it is zero.
    if (lead.minimum === null || lead.maximum === null) {
      if (term.ratio !== 0 && (own.minimum !== null || own.maximum !== null))
        collector.push(
          "range",
          `${path}.ratio`,
          `"${leader.id}" turns without limit, so a ratio of ${term.ratio} drives "${follower}" past its range`,
          term.ratio,
        );
      if (term.ratio === 0) outputs.push(0);
    } else {
      const first: number = term.ratio * lead.minimum;
      const last: number = term.ratio * lead.maximum;
      if (Math.abs(first) === Infinity || Math.abs(last) === Infinity)
        collector.push(
          "range",
          `${path}.ratio`,
          `a ratio of ${term.ratio} cannot drive "${follower}" across "${leader.id}"'s range without overflowing binary64`,
          term.ratio,
        );
      else outputs.push(first, last);
    }
  } else {
    const { table } = term;
    if (table.length < 2) {
      collector.push(
        "range",
        `${path}.table`,
        `a follows table needs at least two rows, but had ${table.length}`,
        table.length,
      );
      return;
    }
    let ordered: boolean = true;
    for (const [k, { leader: input }] of table.entries()) {
      if (k === 0 || input > table[k - 1]!.leader) continue;
      ordered = false;
      collector.push(
        "range",
        `${path}.table[${k}].leader`,
        `a follows table's leader travels must strictly increase, but ${input} follows ${table[k - 1]!.leader}`,
        input,
      );
    }
    if (!ordered) return;
    if (
      lead.minimum === null ||
      lead.maximum === null ||
      table[0]!.leader > lead.minimum ||
      table[table.length - 1]!.leader < lead.maximum
    ) {
      collector.push(
        "range",
        `${path}.table`,
        `a follows table runs from ${table[0]!.leader} to ${table[table.length - 1]!.leader}, short of "${leader.id}"'s range ${lead.minimum ?? "unbounded"} to ${lead.maximum ?? "unbounded"}`,
        table,
      );
      return;
    }

    // Linear between rows, so the travels it gives are extreme at rows inside the leader's range or at the range's ends.
    const read = prepareInterpolateCoupling(table.map((row) => row.leader), table.map((row) => row.follower));
    outputs.push(read(lead.minimum), read(lead.maximum));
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
        path,
        `follows "${leader.id}" drives "${follower}" to ${output}, outside its range ${own.minimum ?? "unbounded"} to ${own.maximum ?? "unbounded"}`,
        output,
      );
      break;
    }
}

/** Tell a follower that its own leader follows in turn, with every joint of the ring. */
function admitChain(
  leader: IAutoMovieAffordanceJoint, follower: string, byId: ReadonlyMap<string, IAutoMovieAffordance>, path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  /** Each joint of the chain with the one that follows it. */
  const behind: Map<string, string> = new Map([[leader.id, follower]]);
  const stack: IAutoMovieAffordance[] = [leader];
  while (stack.length > 0) {
    const at: IAutoMovieAffordance = stack.pop()!;
    for (const id of at.follows === undefined ? [] : couplingLeaders(at.follows)) {
      if (id === follower) {
        const ring: string[] = [];
        for (let member: string = at.id; member !== follower; member = behind.get(member)!) ring.unshift(member);
        collector.push(
          "type",
          path,
          `the follows chain from "${follower}" returns to itself through ${ring.map((member) => `"${member}"`).join(", ")}`,
          leader.id,
        );
        return;
      }
      const next: IAutoMovieAffordance | undefined = byId.get(id);
      if (next === undefined || behind.has(id)) continue;
      behind.set(id, at.id);
      stack.push(next);
    }
  }
}
