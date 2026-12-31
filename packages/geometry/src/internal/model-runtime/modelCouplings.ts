import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelCouplingFormula,
  IAutoMovieModelCouplingStroke,
  IAutoMovieModelPlaceJoint,
  IAutoMovieModelProducts,
  IAutoMovieRigCoupling,
} from "@automovie/interface";

import { affordanceTravelRange } from "../affordance-admission/affordanceTravelRange";
import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { isInvertible } from "../articulated-rig/isInvertible";
import { lawLeaders } from "../articulated-rig/lawLeaders";
import { tableClosureFault } from "../articulated-rig/tableClosureFault";
import { writeJointLaw } from "../articulated-rig/writeJointLaw";
import type { ILineDrive } from "./ILineDrive";
import { LeftOut } from "./LeftOut";
import type { ModelIssues } from "./ModelIssues";
import { driverLimit } from "./driverLimit";
import { fitRows } from "./fitRows";
import { formulaRows } from "./formulaRows";
import { mechanismRows } from "./mechanismRows";
import { pickupRows } from "./pickupRows";
import type { placeModel } from "./placeModel";
import { readTie } from "./readTie";

/**
 * Resolve the ranges of coupled joints after all rest frames exist, independently of the rigid
 * parent tree. A coupling that cannot hold is told, and its follower then moves by itself.
 *
 * @param rigged Every coordinate that is no joint of this model itself: its channels and
 *   shares, and the joints of the models that stand in it. The rig alone reads a coupling with one.
 * @returns The law of each joint that a pose sets from others, and all couplings in the
 *   forms of a rig. What a pose cannot follow stays as it is stated.
 */
export function modelCouplings(
  layout: ReturnType<typeof placeModel>, owners: ReadonlyMap<string, string>,
  joints: IAutoMovieModelProducts.IJoint[], affordances: IAutoMovieModelPlaceJoint[],
  drives: Map<string, ILineDrive>, left: ReadonlyMap<string, LeftOut["cause"]>, rigged: ReadonlySet<string>, issues: ModelIssues,
): { laws: IJointLaw[]; couplings: IAutoMovieRigCoupling[] } {
  /** One end of a ratio. `owner` is the follower that states it. */
  interface IEdge {
    owner: string;
    other: IAutoMovieModelPlaceJoint;
    factor: number;
    inverse: boolean;
  }
  const byId = new Map(affordances.map((site) => [site.id, site]));
  const slots = new Map(joints.map((joint, i) => [joint.id, i]));
  const parents = new Map(joints.map(({ id, parent }) => [id, parent]));
  /** The coupling that each follower follows by. */
  const sources: Map<string, IAutoMovieModelCoupling> = new Map();
  const laws: Map<string, IJointLaw> = new Map();
  const ratios = new Map<string, IEdge[]>();
  const ratioKeysByOwner = new Map<string, string[]>();
  let channelRanges: Map<string, { readonly least: number; readonly most: number } | null | undefined> | undefined;
  const queue: IAutoMovieModelPlaceJoint[] = [];
  /** The followers whose range waits for others. A step gives the joints whose range it found, or null to wait on. */
  const pending: {
    follower: IAutoMovieModelPlaceJoint; missing: string; step: () => readonly IAutoMovieModelPlaceJoint[] | null;
  }[] = [];
  const invalid = new Set<IAutoMovieModelCoupling>();
  for (const source of layout.input.rig?.couplings ?? []) {
    if (source.type === "table" && source.closed) {
      const fault = tableClosureFault(source, layout.path(source));
      if (fault) {
        invalid.add(source);
        issues.tell("model.assembly", fault.kind, fault.segments, fault.reason, fault.value);
      }
    }
    if (source.type !== "sum") continue;
    for (let i: number = 0; i < source.terms.length; ++i) {
      const term = source.terms[i]!;
      if (
        term.count &&
        !(Number.isSafeInteger(term.factor) && term.factor > 0)
      ) {
        invalid.add(source);
        issues.tell(
          "model.assembly",
          "range",
          [...layout.path(source), "terms", i, "factor"],
          "A counted coupling factor must be a positive safe integer.",
          term.factor,
        );
      }
    }
  }
  /** Each coupling with what a pose reads of it. */
  const ties = (layout.input.rig?.couplings ?? [])
    .filter((source) => !invalid.has(source))
    .map((source) => ({
      source,
      tie: readTie(source),
    }));
  for (const { source, tie } of ties) {
    if (!tie) continue;
    if (
      [tie.follower, ...tie.leaders].some(
        (id) => rigged.has(id) || (slots.has(id) && !byId.has(id)),
      )
    ) {
      if (tie.spec && tie.spec.type !== "formula") issues.tell("model.assembly", "unsupported", layout.path(source),
        `${tie.follower} and ${tie.leaders.join(", ")} need one axis each and a place in this model for a ${tie.spec.type}`, tie.follower);
      continue;
    }
    const follower = byId.get(tie.follower);
    if (!follower) {
      issues.attempt("model.assembly", layout.path(source), () =>
        lead(tie.follower, source.id),
      );
      sources.set(tie.follower, source);
      continue;
    }
    if (sources.has(follower.id)) {
      // A rig may bind a joint twice. A pose follows the first one.
      if (!tie.law)
        issues.tell("model.assembly", "duplicate", layout.path(source), `${follower.id} follows something already`, follower.id);
      continue;
    }
    sources.set(follower.id, source);
    trial(follower, () => {
      if (tie.law) {
        const { law } = tie;
        const [term, ...others] = law.terms;
        if (others.length || term!.times !== undefined) {
          const terms = law.terms.map((term) => ({
            term, leader: lead(term.id, follower.id), by: term.times === undefined ? null : lead(term.times, follower.id),
          }));
          pending.push({ follower, missing: `Missing travel on a leader of ${follower.id}`, step: () => combine(law, terms, follower) });
        } else if (term!.type === "ratio")
          gear(law, term!.ratio, lead(term!.id, follower.id), follower);
        else transmit(lead(term!.id, follower.id), follower, term!.table, law);
        return;
      }
      const { spec } = tie;
      const leader = lead(spec.leader.of, follower.id);
      if (spec.type === "stroke") {
        const ratio: number = strokeRatio(spec, leader, follower);
        gear({ id: follower.id, reversible: !spec.holds && ratio !== 0, terms: [{ type: "ratio", id: leader.id, ratio }] }, ratio, leader, follower);
      } else if (spec.type === "pickup")
        pending.push({
          follower, missing: `Missing travel at either end of the stack that lifts ${follower.id}`,
          step: () => {
            const rows = pickupRows(spec, leader, follower, layout, owners, (id) => parents.get(id));
            if (rows) transmit(leader, follower, rows, !spec.holds);
            return rows && [leader, follower];
          },
        });
      else if (spec.type === "formula")
        pending.push({
          follower, missing: `Missing travel on the leader ${leader.id} of ${follower.id}`,
          step: () => {
            const ends = reach(leader);
            if (!ends) return null;
            transmit(leader, follower, formulaRows(spec, rangeOf(leader.id, ends)), !spec.holds);
            return [leader, follower];
          },
        });
      else transmit(leader, follower, mechanismRows(
        spec, leader, follower, layout, owners, (id) => parents.get(id), drives, (
          reason, severity,
        ) => severity === "warning"
          ? issues.warn("model.assembly", "undecided", pathOf(follower), reason, follower.id,
              "Check the line's length between the rows where it must stay exact.")
          : note(follower, reason)), !spec.holds);
    });
  }

  // A measured screw pitch can propagate the elevation stop backwards to its knob.
  for (const id of ratios.keys())
    if (byId.get(id)!.travel !== undefined) queue.push(byId.get(id)!);
  propagate(queue);
  // A stop at either end of a stack limits every member. Alternate the order so
  // a chain declared from either end resolves in two passes.
  let waiting = pending;
  const waitingFollowers: Set<IAutoMovieModelPlaceJoint> = new Set(
    pending.map(({ follower }) => follower),
  );
  while (waiting.length) {
    const open: typeof pending = [];
    for (const entry of waiting) {
      const { follower, step } = entry;
      let known: readonly IAutoMovieModelPlaceJoint[] | null = [];
      if (!trial(follower, () => { known = step(); })) {
        waitingFollowers.delete(follower);
        continue;
      }
      if (known) {
        waitingFollowers.delete(follower);
        propagate([...known]);
      } else open.push(entry);
    }
    if (open.length === waiting.length) {
      for (const { follower, missing } of open)
        trial(follower, () => { throw new RangeError(missing); });
      break;
    }
    waiting = open.reverse();
  }
  const done = new Set<string>();
  const settleActive = new Set<string>();
  const settleStack: string[] = [];
  for (const joint of affordances) settle(joint);
  return {
    laws: [...laws.values()],
    couplings: ties.flatMap(({ source, tie }): IAutoMovieRigCoupling[] => {
      const law: IJointLaw | undefined = tie && sources.get(tie.follower) === source ? laws.get(tie.follower) : undefined;
      if (law && law !== tie?.law)
        return [writeJointLaw(source.id, law, "holds" in source && source.holds !== undefined)];
      if (
        source.type === "formula" && sources.get(source.follower.of) !== source
      )
        return tabulate(source);
      // One that could not hold is told, and nothing follows by it.
      return isMeasured(source) || (!law && tie && sources.get(tie.follower) === source) ? [] : [source];
    }),
  };

  /** The table of a formula that the rig alone reads, or none where a joint follows something already. */
  function tabulate(
    source: IAutoMovieModelCouplingFormula,
  ): IAutoMovieRigCoupling[] {
    const { type: _, value, within, id, ...rest } = source;
    if (
      ![source.leader, source.follower].some(({ of }) => rigged.has(of) || (slots.has(of) && !byId.has(of)))
    )
      return [];
    const table = issues.attempt(
      "model.assembly",
      layout.path(source),
      (): IAutoMovieRigCoupling => {
        const joint: IAutoMovieModelPlaceJoint | undefined = byId.get(
          source.leader.of,
        );
        let range: { readonly least: number; readonly most: number } | null | undefined;
        if (!joint) {
          if (channelRanges === undefined) {
            channelRanges = new Map();
            for (const channel of layout.input.rig?.channels ?? []) {
              const id: string = channel.id;
              if (!channelRanges.has(id)) channelRanges.set(id, channel.range);
            }
          }
          range = channelRanges.get(source.leader.of);
        }
        const ends: readonly number[] = joint
          ? (reach(joint) ?? [])
          : range
            ? [range.least, range.most]
            : [];
        return {
          type: "table",
          id,
          ...rest,
          rows: formulaRows({ value, within }, rangeOf(source.leader.of, ends)),
        };
      },
    );
    return table ? [table] : [];
  }

  /** Both ends that a formula is read between. */
  function rangeOf(
    leader: string,
    [least, greatest]: readonly number[],
  ): readonly [number, number] {
    if (least === undefined || greatest === undefined || least >= greatest)
      throw new RangeError(`${leader} leads by a formula and must be a joint or a channel with a range`);
    return [least, greatest];
  }

  /** Check a follower against its leaders, and then those. Whoever closes a ring of them is told with its members. */
  function settle(member: IAutoMovieModelPlaceJoint): void {
    const law: IJointLaw | undefined = laws.get(member.id);
    if (!law || done.has(member.id)) return;
    if (!trial(member, () => {
      if (settleActive.has(member.id))
        throw new RangeError(`Cyclic transmission through ${settleStack.slice(settleStack.indexOf(member.id)).join(", ")}`);
      const [term, ...others] = law.terms;
      if (others.length || term!.type !== "ratio" || term!.times !== undefined)
        return;
      const { ratio } = term!;
      const leader = byId.get(term!.id)!;
      if (leader.travel === undefined || member.travel === undefined) {
        if (!member.endless || !leader.endless)
          throw new RangeError(`Missing travel on transmission ${member.id}`);
      } else {
        const a = low(leader) * ratio;
        const b = leader.travel * ratio;
        if (Math.min(a, b) >= low(member) && Math.max(a, b) <= member.travel)
          return;
        transmit(leader, member, [...new Set([low(leader), 0, leader.travel])].map((
          at,
        ) =>
          ({ leader: at || 0, follower: at * ratio || 0 })), law.reversible);
      }
    })) return;
    settleActive.add(member.id);
    settleStack.push(member.id);
    try {
      for (const id of lawLeaders(law))
        settle(byId.get(id)!);
    } finally {
      settleStack.pop();
      settleActive.delete(member.id);
    }
    done.add(member.id);
  }

  /** The joint that a follower names. */
  function lead(id: string, follower: string): IAutoMovieModelPlaceJoint {
    const leader = byId.get(id);
    if (!leader && left.has(id)) throw new LeftOut("joint", id, left.get(id));
    if (!leader) throw new RangeError(`Missing leader ${id} of ${follower}`);
    return leader;
  }

  /** Publish a sum once the range of each leader is known, and give its follower all that they reach together. */
  function combine(
    law: IJointLaw,
    terms: readonly {
      readonly term: IJointLaw.ITerm; readonly leader: IAutoMovieModelPlaceJoint; readonly by: IAutoMovieModelPlaceJoint | null;
    }[],
    follower: IAutoMovieModelPlaceJoint,
  ): readonly IAutoMovieModelPlaceJoint[] | null {
    let min = 0;
    let max = 0;
    let endless = false;
    const kept: IJointLaw.ITerm[] = [];
    for (const { term, leader, by } of terms) {
      let termMin: number;
      let termMax: number;
      let hasNonZero: boolean;
      if (term.type === "table") {
        // What is multiplied by a joint at rest gives nothing, whatever its table reads there.
        const { table, whole } = fit(
          term.table,
          leader,
          follower,
          null,
          by !== null,
        );
        termMin = Infinity;
        termMax = -Infinity;
        hasNonZero = false;
        for (let i: number = 0; i < table.length; ++i) {
          const val: number = table[i]!.follower;
          if (val < termMin) termMin = val;
          if (val > termMax) termMax = val;
          if (val !== 0) hasNonZero = true;
        }
        assign(leader, table[0]!.leader, table.at(-1)!.leader, true);
        kept.push(whole ? term : { ...term, table });
      } else {
        const ends = reach(leader);
        if (!ends) return null;
        kept.push(term);
        endless ||= !ends.length && term.ratio !== 0;
        if (ends.length) {
          const a: number = ends[0]! * term.ratio;
          const b: number = ends[1]! * term.ratio;
          termMin = a < b ? a : b;
          termMax = a > b ? a : b;
          hasNonZero = a !== 0 || b !== 0;
        } else {
          termMin = 0;
          termMax = 0;
          hasNonZero = false;
        }
      }
      if (by) {
        const ends = reach(by);
        if (!ends) return null;
        endless ||= !ends.length && hasNonZero;
        if (ends.length) {
          const e0: number = ends[0]!;
          const e1: number = ends[1]!;
          const p0: number = termMin * e0;
          const p1: number = termMin * e1;
          const p2: number = termMax * e0;
          const p3: number = termMax * e1;
          termMin = Math.min(p0, p1, p2, p3);
          termMax = Math.max(p0, p1, p2, p3);
        } else {
          termMin = 0;
          termMax = 0;
        }
      }
      min += termMin;
      max += termMax;
    }
    if (endless && follower.travel === undefined && !follower.endless)
      throw new RangeError(`Missing travel on transmission ${follower.id}`);
    laws.set(
      follower.id,
      kept.every((term, i) => term === law.terms[i])
        ? law
        : { ...law, terms: kept },
    );
    // A stated range may end within the sum. A state that goes past it is told.
    if (!endless && follower.travel === undefined)
      assign(follower, min, max, false);
    return [
      ...terms.flatMap(({ leader, by }) => (by ? [leader, by] : [leader])).filter((
        { travel },
      ) => travel !== undefined),
      ...(endless ? [] : [follower]),
    ];
  }

  /** Both ends of a joint's way, none where it has no end, or null while it waits for others. */
  function reach(joint: IAutoMovieModelPlaceJoint): readonly number[] | null {
    if (joint.travel !== undefined) return [low(joint), joint.travel];
    return joint.endless && !waitingFollowers.has(joint)
      ? []
      : null;
  }

  function pathOf(follower: IAutoMovieModelPlaceJoint): (string | number)[] {
    return [...layout.path(sources.get(follower.id)!)];
  }

  /** Tell what a transmission does not give, and keep what it gives. */
  function note(follower: IAutoMovieModelPlaceJoint, reason: string): void {
    issues.tell(
      "model.assembly",
      "range",
      pathOf(follower),
      reason,
      follower.id,
    );
  }

  /** Take one step for a follower. What stops it is told, and the follower is released. */
  function trial(
    follower: IAutoMovieModelPlaceJoint,
    step: () => void,
  ): boolean {
    if (
      issues.attempt("model.assembly", pathOf(follower), () => { step(); return true; })
    )
      return true;
    laws.delete(follower.id);
    drives.delete(follower.id);
    const ownedKeys: string[] | undefined = ratioKeysByOwner.get(follower.id);
    if (ownedKeys) {
      for (const id of ownedKeys) {
        const edges = ratios.get(id);
        if (edges) ratios.set(id, edges.filter(({ owner }) => owner !== follower.id));
      }
      ratioKeysByOwner.delete(follower.id);
    }
    // It keeps its own ways. Without a stated one it stays at rest, as any other joint does.
    const index = slots.get(follower.id)!;
    const joint = joints[index]!;
    if (follower.travel === undefined && !follower.endless) joints[index] = { ...joint,
      axes: [{ ...joint.axes[0]!, range: [follower.reverse ? -follower.reverse : 0, 0] }] };
    return false;
  }

  /** Check a table and keep what its joints can follow of it. The range of the follower counts where it is bound to it. */
  function fit(
    rows: readonly IJointLaw.IRow[], leader: IAutoMovieModelPlaceJoint, follower: IAutoMovieModelPlaceJoint,
    bound: IAutoMovieModelPlaceJoint | null, multiplied: boolean = false,
  ): { table: readonly IJointLaw.IRow[]; whole: boolean } {
    check(rows, follower, multiplied);
    const range = (site: IAutoMovieModelPlaceJoint | null) =>
      site?.travel === undefined ? null : [low(site), site.travel] as const;
    const { rows: table, faults } = fitRows(rows, range(leader), range(bound));
    for (const fault of faults) note(follower, fault === "leader"
      ? `Transmission of ${follower.id} goes from ${rows[0]!.leader} to ${rows.at(-1)!.leader}, other than the declared range of ${leader.id}`
      : `Transmission outside declared range of ${follower.id}, which stands at its stop there`);
    return { table, whole: !faults.length };
  }

  /**
   * Publish a table as far as both joints can follow it, and give the ranges its rows span.
   *
   * @param by The stated law of these rows, or whether the follower could lead them back.
   */
  function transmit(
    leader: IAutoMovieModelPlaceJoint, follower: IAutoMovieModelPlaceJoint, rows: readonly IJointLaw.IRow[], by: IJointLaw | boolean,
  ): void {
    const { table, whole } = fit(rows, leader, follower, follower);
    // The exact answer of a line knows no stop.
    if (!whole) drives.delete(follower.id);
    const [first, last] = [table[0]!.leader, table.at(-1)!.leader];
    let min: number = Infinity;
    let max: number = -Infinity;
    for (let i: number = 0; i < table.length; ++i) {
      const val: number = table[i]!.follower;
      if (val < min) min = val;
      if (val > max) max = val;
    }
    // Neither takes a range from a table that the other cannot follow.
    admit(leader, first, last, true);
    admit(follower, min, max, false);
    assign(leader, first, last, true);
    assign(follower, min, max, false);
    if (typeof by !== "boolean" && whole) laws.set(follower.id, by);
    else {
      const terms: readonly IJointLaw.ITerm[] = [
        { type: "table", id: leader.id, table },
      ];
      const back: boolean = typeof by === "boolean" ? by : by.reversible;
      // The exact answer of a line leads one way.
      laws.set(follower.id, {
        id: follower.id,
        reversible: back && !drives.has(follower.id) && isInvertible(terms),
        terms,
      });
    }
  }

  /** Bind two joints by a ratio, each of which may give the other its range. */
  function gear(
    law: IJointLaw,
    ratio: number,
    leader: IAutoMovieModelPlaceJoint,
    follower: IAutoMovieModelPlaceJoint,
  ): void {
    laws.set(follower.id, law);
    connect(follower.id, leader, follower, ratio, false);
    if (ratio) connect(follower.id, follower, leader, ratio, true);
  }

  /** Check that the leader's places rise from row to row and that both joints rest together, unless another joint sees to that. */
  function check(
    table: readonly IJointLaw.IRow[],
    follower: IAutoMovieModelPlaceJoint,
    multiplied: boolean,
  ): void {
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
  function propagate(known: IAutoMovieModelPlaceJoint[]): void {
    for (const joint of known) {
      for (
        const { owner, other, factor, inverse } of
        ratios.get(joint.id) ??
        []
      ) {
        if (other.travel !== undefined || !laws.has(owner)) continue;
        if (trial(byId.get(owner)!, () => {
          const a = inverse ? driverLimit(low(joint), factor) : low(joint) * factor;
          const b = inverse ? driverLimit(joint.travel!, factor) : joint.travel! * factor;
          assign(other, Math.min(a, b), Math.max(a, b), false);
        })) known.push(other);
      }
    }
  }

  function strokeRatio(
    { travel }: IAutoMovieModelCouplingStroke, leader: IAutoMovieModelPlaceJoint,
    follower: IAutoMovieModelPlaceJoint,
  ): number {
    const way: number | undefined = travel ?? follower.travel;
    if (!leader.travel || way === undefined)
      throw new RangeError(`The stroke of ${follower.id} needs the whole travel of ${leader.id} and its own way`);
    return driverLimit(way, leader.travel);
  }

  function connect(
    owner: string, from: IAutoMovieModelPlaceJoint, other: IAutoMovieModelPlaceJoint, factor: number, inverse: boolean,
  ): void {
    const edges = ratios.get(from.id) ?? [];
    edges.push({ owner, other, factor, inverse });
    ratios.set(from.id, edges);
    let ownedKeys: string[] | undefined = ratioKeysByOwner.get(owner);
    if (!ownedKeys) ratioKeysByOwner.set(owner, ownedKeys = []);
    ownedKeys.push(from.id);
  }

  function low(site: IAutoMovieModelPlaceJoint): number {
    return affordanceTravelRange(site).minimum ?? 0;
  }

  /** Ask whether a joint can go this range. */
  function admit(
    site: IAutoMovieModelPlaceJoint,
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
    site: IAutoMovieModelPlaceJoint,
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

/** Whether a coupling has a form that only a model states. */
function isMeasured(
  coupling: IAutoMovieModelCoupling,
): coupling is Exclude<IAutoMovieModelCoupling, IAutoMovieRigCoupling> {
  return ["formula", "line", "linkage","passing", "pickup", "stroke"].includes(
    coupling.type,
  );
}
