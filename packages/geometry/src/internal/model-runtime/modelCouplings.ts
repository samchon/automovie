import type {
  IAutoMovieAffordanceCoupling,
  IAutoMovieAffordanceCouplingRatio,
  IAutoMovieAffordanceJoint,
  IAutoMovieModelCouplingPickup,
  IAutoMovieModelCouplingStroke,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import { JOINT_TRAITS } from "../affordance-admission/JOINT_TRAITS";
import { affordanceTravelRange } from "../affordance-admission/affordanceTravelRange";
import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import type { ILineDrive } from "./ILineDrive";
import { LeftOut } from "./LeftOut";
import type { ModelIssues } from "./ModelIssues";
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
  const pickups: {
    spec: IAutoMovieModelCouplingPickup; leader: IAutoMovieAffordanceJoint; follower: IAutoMovieAffordanceJoint;
  }[] = [];
  for (const source of layout.input.joints) {
    if (source.kind === "ball" || !source.follows || sources.has(source.id))
      continue;
    const spec = source.follows;
    const follower = byId.get(source.id);
    if (!follower) continue;
    sources.set(source.id, source);
    trial(follower, () => {
      const leader = byId.get(spec.id);
      if (!leader && left.has(spec.id))
        throw new LeftOut("joint", spec.id, left.get(spec.id));
      if (!leader)
        throw new RangeError(`Missing leader ${spec.id} of ${source.id}`);
      if (spec.type === "ratio" || spec.type === "stroke") {
        const edge = spec.type === "ratio" ? spec : strokeRatio(spec, leader, follower);
        if (!edge.ratio && edge.reversible)
          throw new RangeError(`Invalid transmission ratio at ${source.id}`);
        follower.follows = edge;
        connect(follower.id, leader, follower, edge.ratio, false);
        if (edge.ratio)
          connect(follower.id, follower, leader, edge.ratio, true);
      } else if (spec.type === "pickup")
        pickups.push({ spec, leader, follower });
      else transmit(spec, leader, follower,
        spec.type === "table" ? spec.table : mechanismRows(
          spec, leader, follower, layout, owners, (id) => parents.get(id), drives));
    });
  }

  // A measured screw pitch can propagate the elevation stop backwards to its knob.
  for (const id of ratios.keys())
    if (byId.get(id)!.travel !== undefined) queue.push(byId.get(id)!);
  propagate(queue);
  // A stop at either end of a stack limits every member. Alternate the order so
  // a chain declared from either end resolves in two passes.
  const placed = new Map(joints.map((joint) => [joint.id, joint]));
  let waiting = pickups;
  while (waiting.length) {
    const open = waiting.filter(({ spec, leader, follower }): boolean => {
      let rows: IAutoMovieAffordanceCoupling.IPoint[] | null = [];
      if (!trial(follower, () => {
        rows = pickupRows(spec, leader, follower, layout, owners, placed);
        if (rows) transmit(spec, leader, follower, rows);
      })) return false;
      if (rows) propagate([leader, follower]);
      return !rows;
    });
    if (open.length === waiting.length) {
      for (const { follower } of open) trial(follower, () => {
        throw new RangeError(`Missing travel at either end of the stack that lifts ${follower.id}`);
      });
      break;
    }
    waiting = open.reverse();
  }
  const done = new Set<string>();
  for (const joint of affordances) {
    const chain = new Set<string>();
    let next = joint;
    while (next.follows && !done.has(next.id)) {
      const member: IAutoMovieAffordanceJoint = next;
      const edge: IAutoMovieAffordanceCoupling = next.follows;
      const leader = byId.get(edge.id)!;
      if (!trial(member, () => {
        if (chain.has(member.id))
          throw new RangeError(`Cyclic transmission at ${member.id}`);
        chain.add(member.id);
        if (edge.type !== "ratio") return;
        if (leader.travel === undefined || member.travel === undefined) {
          if (!JOINT_TRAITS[member.kind].endless || !JOINT_TRAITS[leader.kind].endless)
            throw new RangeError(`Missing travel on transmission ${member.id}`);
        } else {
          const a = low(leader) * edge.ratio;
          const b = leader.travel * edge.ratio;
          assign(member, Math.min(a, b), Math.max(a, b), false);
        }
      })) break;
      next = leader;
    }
    for (const id of chain) done.add(id);
  }

  /** Take one step for a follower. What stops it is told, and the follower is released. */
  function trial(follower: IAutoMovieAffordanceJoint, step: () => void): boolean {
    const path = [
      ...layout.path(sources.get(follower.id) ?? follower),
      "follows",
    ];
    if (issues.attempt("model.assembly", path, () => { step(); return true; }))
      return true;
    delete follower.follows;
    drives.delete(follower.id);
    for (const [id, edges] of ratios)
      ratios.set(id, edges.filter(({ owner }) => owner !== follower.id));
    // It keeps its own ways. Without a stated one it stays at rest, as any other joint does.
    const index = slots.get(follower.id)!;
    const joint = joints[index]!;
    if (follower.travel === undefined && !JOINT_TRAITS[follower.kind].endless) joints[index] = { ...joint,
      axes: [{ ...joint.axes[0]!, range: [follower.reverse ? -follower.reverse : 0, 0] }] };
    return false;
  }

  /** Publish a table and give the ranges its rows span. */
  function transmit(
    spec: { id: string; reversible?: boolean }, leader: IAutoMovieAffordanceJoint, follower: IAutoMovieAffordanceJoint,
    table: IAutoMovieAffordanceCoupling.IPoint[],
  ): void {
    const first = table[0];
    if (!first || table.length < 2)
      throw new RangeError(`Missing transmission intervals at ${follower.id}`);
    const sign = Math.sign(table[1]!.follower - first.follower);
    let min = Infinity;
    let max = -Infinity;
    let resting = false;
    for (const [i, row] of table.entries()) {
      const last = table[i - 1];
      if (
        last &&
        (last.leader >= row.leader ||
        (spec.reversible &&
        sign * (row.follower -
        last.follower) <= 0))
      )
        throw new RangeError(`Invalid transmission interval at ${follower.id} row ${i}`);
      if (!row.leader && !row.follower) resting = true;
      if (last && last.leader < 0 && row.leader > 0 &&
        last.follower * row.leader === row.follower * last.leader) resting =
          true;
      min = Math.min(min, row.follower);
      max = Math.max(max, row.follower);
    }
    if (!resting)
      throw new RangeError(`Transmission on ${follower.id} does not preserve rest`);
    // Neither takes a range from a table that the other cannot follow.
    admit(leader, first.leader, table.at(-1)!.leader, true);
    admit(follower, min, max, false);
    assign(leader, first.leader, table.at(-1)!.leader, true);
    assign(follower, min, max, false);
    follower.follows = { type: "table", id: spec.id, table,
      ...(spec.reversible !== undefined && { reversible: spec.reversible }) };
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
    // A joint that goes alike both ways would go as far there without a stated other way.
    if (
      JOINT_TRAITS[site.kind].alike ? site.reverse !== undefined || min !== -max : min < 0
    )
      site.reverse = 0 - min;
    site.travel = max || 0;
    const index = slots.get(site.id)!;
    const joint = joints[index]!;
    joints[index] =
      { ...joint, axes: [{ ...joint.axes[0]!, range: [min || 0, max || 0] }] };
  }
}
