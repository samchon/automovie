import type {
  IAutoMovieAffordanceCoupling,
  IAutoMovieAffordanceCouplingRatio,
  IAutoMovieAffordanceJoint,
  IAutoMovieModelCouplingStroke,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import { affordanceTravelRange } from "../affordance-admission/affordanceTravelRange";
import { couplingLeaders } from "../articulated-rig/couplingLeaders";
import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import type { ILineDrive } from "./ILineDrive";
import { LeftOut } from "./LeftOut";
import type { ModelIssues } from "./ModelIssues";
import { fitRows } from "./fitRows";
import { mechanismRows } from "./mechanismRows";
import { pickupRows } from "./pickupRows";
import type { placeModel } from "./placeModel";

/**
 * Resolve transmission ranges after all rest frames exist, independently of the rigid
 * parent tree. A transmission that cannot hold is told at its follower, which then moves
 * by itself.
 */
export function modelCouplings(
  layout: ReturnType<typeof placeModel>, owners: ReadonlyMap<string, string>,
  joints: IAutoMovieModelProducts.IJoint[], affordances: IAutoMovieAffordanceJoint[],
  drives: Map<string, ILineDrive>, left: ReadonlyMap<string, LeftOut["cause"]>, issues: ModelIssues,
): void {
  /** One end of a ratio. `owner` is the follower that states it. */
  interface IEdge {
    owner: string;
    other: IAutoMovieAffordanceJoint;
    factor: number;
    inverse: boolean;
  }
  const byId = new Map(affordances.map((site) => [site.id, site]));
  const slots = new Map(joints.map((joint, i) => [joint.id, i]));
  const parents = new Map(joints.map(({ id, parent }) => [id, parent]));
  const sources: Map<string, object> = new Map();
  const ratios = new Map<string, IEdge[]>();
  const queue: IAutoMovieAffordanceJoint[] = [];
  /** The followers whose range waits for others. A step gives the joints whose range it found, or null to wait on. */
  const pending: {
    follower: IAutoMovieAffordanceJoint; missing: string; step: () => readonly IAutoMovieAffordanceJoint[] | null;
  }[] = [];
  for (const source of layout.input.joints) {
    if (source.kind === "ball" || !source.follows || sources.has(source.id))
      continue;
    const spec = source.follows;
    const follower = byId.get(source.id);
    if (!follower) continue;
    sources.set(source.id, source);
    trial(follower, () => {
      if (spec.type === "sum") {
        if (!spec.terms.length) throw new RangeError(`Missing leaders of ${source.id}`);
        const terms = spec.terms.map((term) => ({
          term, leader: lead(term.id, source.id), by: term.times === undefined ? null : lead(term.times, source.id),
        }));
        pending.push({ follower, missing: `Missing travel on a leader of ${follower.id}`, step: () => combine(spec, terms, follower) });
        return;
      }
      const leader = lead(spec.id, source.id);
      if (spec.type === "ratio" || spec.type === "stroke") {
        const edge = spec.type === "ratio" ? spec : strokeRatio(spec, leader, follower);
        if (!edge.ratio && edge.reversible)
          throw new RangeError(`Invalid transmission ratio at ${source.id}`);
        follower.follows = edge;
        connect(follower.id, leader, follower, edge.ratio, false);
        if (edge.ratio)
          connect(follower.id, follower, leader, edge.ratio, true);
      } else if (spec.type === "pickup")
        pending.push({
          follower, missing: `Missing travel at either end of the stack that lifts ${follower.id}`,
          step: () => {
            const rows = pickupRows(spec, leader, follower, layout, owners, placed);
            if (rows) transmit(spec, leader, follower, rows);
            return rows && [leader, follower];
          },
        });
      else transmit(spec, leader, follower,
        spec.type === "table" ? spec.table : mechanismRows(
          spec, leader, follower, layout, owners, (id) => parents.get(id), drives, (reason) => note(follower, reason)));
    });
  }

  // A measured screw pitch can propagate the elevation stop backwards to its knob.
  for (const id of ratios.keys())
    if (byId.get(id)!.travel !== undefined) queue.push(byId.get(id)!);
  propagate(queue);
  // A stop at either end of a stack limits every member. Alternate the order so
  // a chain declared from either end resolves in two passes.
  const placed = new Map(joints.map((joint) => [joint.id, joint]));
  let waiting = pending;
  while (waiting.length) {
    const open = waiting.filter(({ follower, step }): boolean => {
      let known: readonly IAutoMovieAffordanceJoint[] | null = [];
      if (!trial(follower, () => { known = step(); })) return false;
      if (known) propagate([...known]);
      return !known;
    });
    if (open.length === waiting.length) {
      for (const { follower, missing } of open) trial(follower, () => { throw new RangeError(missing); });
      break;
    }
    waiting = open.reverse();
  }
  const done = new Set<string>();
  for (const joint of affordances) settle(joint, []);

  /** Check a follower against its leaders, and then those. Whoever closes a ring of them is told with its members. */
  function settle(member: IAutoMovieAffordanceJoint, path: readonly string[]): void {
    const edge: IAutoMovieAffordanceCoupling | undefined = member.follows;
    if (!edge || done.has(member.id)) return;
    if (!trial(member, () => {
      const first = path.indexOf(member.id);
      if (first >= 0)
        throw new RangeError(`Cyclic transmission through ${path.slice(first).join(", ")}`);
      if (edge.type !== "ratio") return;
      const leader = byId.get(edge.id)!;
      if (leader.travel === undefined || member.travel === undefined) {
        if (!member.endless || !leader.endless)
          throw new RangeError(`Missing travel on transmission ${member.id}`);
      } else {
        const a = low(leader) * edge.ratio;
        const b = leader.travel * edge.ratio;
        if (Math.min(a, b) >= low(member) && Math.max(a, b) <= member.travel) return;
        transmit(edge, leader, member, [...new Set([low(leader), 0, leader.travel])].map((at) =>
          ({ leader: at || 0, follower: at * edge.ratio || 0 })));
      }
    })) return;
    for (const id of couplingLeaders(edge)) settle(byId.get(id)!, [...path, member.id]);
    done.add(member.id);
  }

  /** The joint that a follower names. */
  function lead(id: string, follower: string): IAutoMovieAffordanceJoint {
    const leader = byId.get(id);
    if (!leader && left.has(id)) throw new LeftOut("joint", id, left.get(id));
    if (!leader) throw new RangeError(`Missing leader ${id} of ${follower}`);
    return leader;
  }

  /** Publish a sum once the range of each leader is known, and give its follower all that they reach together. */
  function combine(
    spec: IAutoMovieAffordanceCoupling.ISum,
    terms: readonly {
      readonly term: IAutoMovieAffordanceCoupling.ITerm; readonly leader: IAutoMovieAffordanceJoint; readonly by: IAutoMovieAffordanceJoint | null;
    }[],
    follower: IAutoMovieAffordanceJoint,
  ): readonly IAutoMovieAffordanceJoint[] | null {
    let min = 0;
    let max = 0;
    let endless = false;
    const kept: IAutoMovieAffordanceCoupling.ITerm[] = [];
    for (const { term, leader, by } of terms) {
      let ways: readonly number[];
      if (term.type === "table") {
        // What is multiplied by a joint at rest gives nothing, whatever its table reads there.
        const { table } = fit(term.table, leader, follower, null, by !== null);
        ways = table.map((row) => row.follower);
        assign(leader, table[0]!.leader, table.at(-1)!.leader, true);
        kept.push({ ...term, table });
      } else {
        const ends = reach(leader);
        if (!ends) return null;
        kept.push(term);
        endless ||= !ends.length && term.ratio !== 0;
        ways = ends.length ? ends.map((end) => end * term.ratio) : [0];
      }
      if (by) {
        const ends = reach(by);
        if (!ends) return null;
        endless ||= !ends.length && ways.some((way) => way !== 0);
        ways = ends.length ? ways.flatMap((way) => ends.map((end) => way * end)) : [0];
      }
      min += Math.min(...ways);
      max += Math.max(...ways);
    }
    if (endless && follower.travel === undefined && !follower.endless)
      throw new RangeError(`Missing travel on transmission ${follower.id}`);
    follower.follows = { ...spec, terms: kept };
    // A stated range may end within the sum. A state that goes past it is told.
    if (!endless && follower.travel === undefined) assign(follower, min, max, false);
    return [
      ...terms.flatMap(({ leader, by }) => (by ? [leader, by] : [leader])).filter(({ travel }) => travel !== undefined),
      ...(endless ? [] : [follower]),
    ];
  }

  /** Both ends of a joint's way, none where it has no end, or null while it waits for others. */
  function reach(joint: IAutoMovieAffordanceJoint): readonly number[] | null {
    if (joint.travel !== undefined) return [low(joint), joint.travel];
    return joint.endless && !waiting.some((other) => other.follower === joint) ? [] : null;
  }

  function pathOf(follower: IAutoMovieAffordanceJoint): (string | number)[] {
    return [...layout.path(sources.get(follower.id) ?? follower), "follows"];
  }

  /** Tell what a transmission does not give, and keep what it gives. */
  function note(follower: IAutoMovieAffordanceJoint, reason: string): void {
    issues.tell("model.assembly", "range", pathOf(follower), reason, follower.id);
  }

  /** Take one step for a follower. What stops it is told, and the follower is released. */
  function trial(follower: IAutoMovieAffordanceJoint, step: () => void): boolean {
    if (issues.attempt("model.assembly", pathOf(follower), () => { step(); return true; }))
      return true;
    delete follower.follows;
    drives.delete(follower.id);
    for (const [id, edges] of ratios)
      ratios.set(id, edges.filter(({ owner }) => owner !== follower.id));
    // It keeps its own ways. Without a stated one it stays at rest, as any other joint does.
    const index = slots.get(follower.id)!;
    const joint = joints[index]!;
    if (follower.travel === undefined && !follower.endless) joints[index] = { ...joint,
      axes: [{ ...joint.axes[0]!, range: [follower.reverse ? -follower.reverse : 0, 0] }] };
    return false;
  }

  /** Check a table and keep what its joints can follow of it. The range of the follower counts where it is bound to it. */
  function fit(
    rows: IAutoMovieAffordanceCoupling.IPoint[], leader: IAutoMovieAffordanceJoint, follower: IAutoMovieAffordanceJoint,
    bound: IAutoMovieAffordanceJoint | null, multiplied: boolean = false,
  ): { table: IAutoMovieAffordanceCoupling.IPoint[]; whole: boolean } {
    check(rows, follower, multiplied);
    const range = (site: IAutoMovieAffordanceJoint | null) =>
      site?.travel === undefined ? null : [low(site), site.travel] as const;
    const { rows: table, faults } = fitRows(rows, range(leader), range(bound));
    for (const fault of faults) note(follower, fault === "leader"
      ? `Transmission of ${follower.id} goes from ${rows[0]!.leader} to ${rows.at(-1)!.leader}, other than the declared range of ${leader.id}`
      : `Transmission outside declared range of ${follower.id}, which stands at its stop there`);
    return { table, whole: !faults.length };
  }

  /** Publish a table as far as both joints can follow it, and give the ranges its rows span. */
  function transmit(
    spec: { id: string; reversible?: boolean }, leader: IAutoMovieAffordanceJoint, follower: IAutoMovieAffordanceJoint,
    rows: IAutoMovieAffordanceCoupling.IPoint[],
  ): void {
    const { table, whole } = fit(rows, leader, follower, follower);
    // The exact answer of a line knows no stop.
    if (!whole) drives.delete(follower.id);
    const [first, last] = [table[0]!.leader, table.at(-1)!.leader];
    const ways = table.map((row) => row.follower);
    const [min, max] = [Math.min(...ways), Math.max(...ways)];
    const steps = table.slice(1).map((row, i) => Math.sign(row.follower - table[i]!.follower));
    const single = steps.every((step) => step && step === steps[0]);
    if (spec.reversible && !single)
      note(follower, `${follower.id} stands at one place for several of ${leader.id}, so it cannot lead back`);
    // Neither takes a range from a table that the other cannot follow.
    admit(leader, first, last, true);
    admit(follower, min, max, false);
    assign(leader, first, last, true);
    assign(follower, min, max, false);
    follower.follows = { type: "table", id: spec.id, table,
      ...(spec.reversible !== undefined && { reversible: spec.reversible && single }) };
  }

  /** Check that the leader's places rise from row to row and that both joints rest together, unless another joint sees to that. */
  function check(table: readonly IAutoMovieAffordanceCoupling.IPoint[], follower: IAutoMovieAffordanceJoint, multiplied: boolean): void {
    const first = table[0];
    if (!first || table.length < 2)
      throw new RangeError(`Missing transmission intervals at ${follower.id}`);
    let resting = multiplied;
    for (const [i, row] of table.entries()) {
      const last = table[i - 1];
      if (last && last.leader >= row.leader)
        throw new RangeError(`Invalid transmission interval at ${follower.id} row ${i}`);
      if (!row.leader && !row.follower) resting = true;
      if (last && last.leader < 0 && row.leader > 0 &&
        last.follower * row.leader === row.follower * last.leader) resting =
          true;
    }
    if (!resting)
      throw new RangeError(`Transmission on ${follower.id} does not preserve rest`);
  }

  /** Pass the ranges of these joints along every ratio they drive or are driven by. */
  function propagate(known: IAutoMovieAffordanceJoint[]): void {
    for (const joint of known) {
      for (
        const { owner, other, factor, inverse } of
        ratios.get(joint.id) ??
        []
      ) {
        if (other.travel !== undefined || !byId.get(owner)!.follows) continue;
        if (trial(byId.get(owner)!, () => {
          const a = inverse ? driverLimit(low(joint), factor) : low(joint) * factor;
          const b = inverse ? driverLimit(joint.travel!, factor) : joint.travel! * factor;
          assign(other, Math.min(a, b), Math.max(a, b), false);
        })) known.push(other);
      }
    }
  }

  function strokeRatio(
    { id, travel, reversible }: IAutoMovieModelCouplingStroke, leader: IAutoMovieAffordanceJoint,
    follower: IAutoMovieAffordanceJoint,
  ): IAutoMovieAffordanceCouplingRatio {
    const way: number | undefined = travel ?? follower.travel;
    if (!leader.travel || way === undefined)
      throw new RangeError(`The stroke of ${follower.id} needs the whole travel of ${id} and its own way`);
    return {
      type: "ratio",
      id,
      ratio: driverLimit(way, leader.travel),
      ...(reversible !== undefined && { reversible }),
    };
  }

  // A correctly rounded quotient is at most one adjacent value beyond the stop.
  // Check the same binary64 multiplication that will move the follower.
  function driverLimit(stop: number, ratio: number): number {
    if (stop === 0) return 0;
    let driver = stop / ratio;
    // Own inverse ratio division can overflow binary64.
    if (Math.abs(driver) === Infinity)
      throw new RangeError("Unrepresentable inverse transmission stop");
    if (Math.abs(driver * ratio) > Math.abs(stop))
      driver = adjacentFloat64(driver, driver < 0);
    if (driver === 0)
      throw new RangeError("Unrepresentable inverse transmission stop");
    return driver;
  }

  function connect(
    owner: string, from: IAutoMovieAffordanceJoint, other: IAutoMovieAffordanceJoint, factor: number, inverse: boolean,
  ): void {
    const edges = ratios.get(from.id) ?? [];
    edges.push({ owner, other, factor, inverse });
    ratios.set(from.id, edges);
  }

  function low(site: IAutoMovieAffordanceJoint): number {
    return affordanceTravelRange(site).minimum ?? 0;
  }

  /** Ask whether a joint can go this range. */
  function admit(
    site: IAutoMovieAffordanceJoint,
    min: number,
    max: number,
    entire: boolean,
  ): void {
    // Own ratio multiplication can overflow binary64.
    if (
      Math.abs(min) === Infinity ||
      Math.abs(max) === Infinity ||
      min > 0 ||
      max < 0
    )
      throw new RangeError(`Invalid derived range of ${site.id}`);
    if (site.travel !== undefined &&
      (entire ? min !== low(site) || max !== site.travel : min < low(site) || max > site.travel))
      throw new RangeError(`Transmission outside declared range of ${site.id}`);
  }

  function assign(
    site: IAutoMovieAffordanceJoint,
    min: number,
    max: number,
    entire: boolean,
  ): void {
    admit(site, min, max, entire);
    if (site.travel !== undefined) return;
    if (min < 0) site.reverse = 0 - min;
    site.travel = max || 0;
    const index = slots.get(site.id)!;
    const joint = joints[index]!;
    joints[index] =
      { ...joint, axes: [{ ...joint.axes[0]!, range: [min || 0, max || 0] }] };
  }
}
