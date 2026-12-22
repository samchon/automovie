import type {
  IAutoMovieAffordance, IAutoMovieAffordanceCoupling, IAutoMovieAffordanceCouplingRatio,
  IAutoMovieModelCouplingPickup, IAutoMovieModelCouplingStroke, IAutoMovieModelProducts,
} from "@automovie/interface";

import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import type { ILineDrive } from "./ILineDrive";
import { mechanismRows } from "./mechanismRows";
import { pickupRows } from "./pickupRows";
import type { placeModel } from "./placeModel";

/** Resolve transmission ranges after all rest frames exist, independently of the rigid parent tree. */
export function modelCouplings(
  layout: ReturnType<typeof placeModel>, owners: ReadonlyMap<string, string>,
  joints: IAutoMovieModelProducts.IJoint[], affordances: IAutoMovieAffordance[],
  drives: Map<string, ILineDrive>,
): void {
  const byId = new Map(affordances.map((site) => [site.id, site]));
  const slots = new Map(joints.map((joint, i) => [joint.id, i]));
  const ratios = new Map<string, { other: IAutoMovieAffordance; factor: number; inverse: boolean }[]>();
  const queue: IAutoMovieAffordance[] = [];
  const pickups: {
    spec: IAutoMovieModelCouplingPickup; leader: IAutoMovieAffordance; follower: IAutoMovieAffordance;
  }[] = [];
  for (const source of layout.input.joints) {
    if (source.kind === "ball" || !source.follows) continue;
    const spec = source.follows;
    const leader = byId.get(spec.id);
    const follower = byId.get(source.id)!;
    if (!leader) throw new RangeError(`Missing leader ${spec.id} of ${source.id}`);
    if (spec.type === "ratio" || spec.type === "stroke") {
      const edge = spec.type === "ratio" ? spec : strokeRatio(spec, leader, follower);
      if (!edge.ratio && edge.reversible)
        throw new RangeError(`Invalid transmission ratio at ${source.id}`);
      follower.follows = edge;
      connect(leader, follower, edge.ratio, false);
      if (edge.ratio) connect(follower, leader, edge.ratio, true);
      continue;
    }
    if (spec.type === "pickup") {
      pickups.push({ spec, leader, follower });
      continue;
    }
    transmit(spec, leader, follower,
      spec.type === "table" ? spec.table : mechanismRows(spec, leader, follower, layout, owners, drives));
  }

  // A measured screw pitch can propagate the elevation stop backwards to its knob.
  for (const id of ratios.keys()) if (byId.get(id)!.travel !== undefined) queue.push(byId.get(id)!);
  propagate(queue);
  // A stop at either end of a stack limits every member. Alternate the order so
  // a chain declared from either end resolves in two passes.
  const placed = new Map(joints.map((joint) => [joint.id, joint]));
  let waiting = pickups;
  while (waiting.length) {
    const open = waiting.filter(({ spec, leader, follower }): boolean => {
      const rows = pickupRows(spec, leader, follower, layout, owners, placed);
      if (!rows) return true;
      transmit(spec, leader, follower, rows);
      propagate([leader, follower]);
      return false;
    });
    if (open.length === waiting.length)
      throw new RangeError(`Missing travel at either end of the stack that lifts ${open[0]!.follower.id}`);
    waiting = open.reverse();
  }
  const done = new Set<string>();
  for (const joint of affordances) {
    const chain = new Set<string>();
    let next = joint;
    while (next.follows && !done.has(next.id)) {
      if (chain.has(next.id)) throw new RangeError(`Cyclic transmission at ${next.id}`);
      chain.add(next.id);
      const edge: IAutoMovieAffordanceCoupling = next.follows;
      const leader = byId.get(edge.id)!;
      if (edge.type === "ratio") {
        if (leader.travel === undefined || next.travel === undefined) {
          if (next.kind !== "crank" || leader.kind !== "crank")
            throw new RangeError(`Missing travel on transmission ${next.id}`);
        } else {
          const a = low(leader) * edge.ratio;
          const b = leader.travel * edge.ratio;
          assign(next, Math.min(a, b), Math.max(a, b), false);
        }
      }
      next = leader;
    }
    for (const id of chain) done.add(id);
  }

  /** Publish a table and give the ranges its rows span. */
  function transmit(
    spec: { id: string; reversible?: boolean }, leader: IAutoMovieAffordance, follower: IAutoMovieAffordance,
    table: IAutoMovieAffordanceCoupling.IPoint[],
  ): void {
    const first = table[0];
    if (!first || table.length < 2) throw new RangeError(`Missing transmission intervals at ${follower.id}`);
    const sign = Math.sign(table[1]!.follower - first.follower);
    let min = Infinity;
    let max = -Infinity;
    let resting = false;
    for (const [i, row] of table.entries()) {
      const last = table[i - 1];
      if (last && (last.leader >= row.leader || (spec.reversible && sign * (row.follower - last.follower) <= 0)))
        throw new RangeError(`Invalid transmission interval at ${follower.id} row ${i}`);
      if (!row.leader && !row.follower) resting = true;
      if (last && last.leader < 0 && row.leader > 0 &&
        last.follower * row.leader === row.follower * last.leader) resting = true;
      min = Math.min(min, row.follower);
      max = Math.max(max, row.follower);
    }
    if (!resting) throw new RangeError(`Transmission on ${follower.id} does not preserve rest`);
    assign(leader, first.leader, table.at(-1)!.leader, true);
    assign(follower, min, max, false);
    follower.follows = { type: "table", id: spec.id, table,
      ...(spec.reversible !== undefined && { reversible: spec.reversible }) };
  }

  /** Pass the ranges of these joints along every ratio they drive or are driven by. */
  function propagate(known: IAutoMovieAffordance[]): void {
    for (const joint of known) {
      for (const { other, factor, inverse } of ratios.get(joint.id) ?? []) {
        if (other.travel !== undefined) continue;
        const a = inverse ? driverLimit(low(joint), factor) : low(joint) * factor;
        const b = inverse ? driverLimit(joint.travel!, factor) : joint.travel! * factor;
        assign(other, Math.min(a, b), Math.max(a, b), false);
        known.push(other);
      }
    }
  }

  function strokeRatio(
    { id, travel, reversible }: IAutoMovieModelCouplingStroke, leader: IAutoMovieAffordance,
    follower: IAutoMovieAffordance,
  ): IAutoMovieAffordanceCouplingRatio {
    const way: number | undefined = travel ?? follower.travel;
    if (!leader.travel || way === undefined)
      throw new RangeError(`The stroke of ${follower.id} needs the whole travel of ${id} and its own way`);
    return { type: "ratio", id, ratio: driverLimit(way, leader.travel), ...(reversible !== undefined && { reversible }) };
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

  function connect(from: IAutoMovieAffordance, other: IAutoMovieAffordance, factor: number, inverse: boolean): void {
    const edges = ratios.get(from.id) ?? [];
    edges.push({ other, factor, inverse });
    ratios.set(from.id, edges);
  }

  function low(site: IAutoMovieAffordance): number {
    return -(site.kind === "wheel" ? site.travel! : site.reverse ?? 0);
  }

  function assign(site: IAutoMovieAffordance, min: number, max: number, entire: boolean): void {
    // Own ratio multiplication can overflow binary64.
    if (Math.abs(min) === Infinity || Math.abs(max) === Infinity || min > 0 || max < 0)
      throw new RangeError(`Invalid derived range of ${site.id}`);
    if (site.travel !== undefined) {
      if (entire ? min !== low(site) || max !== site.travel : min < low(site) || max > site.travel)
        throw new RangeError(`Transmission outside declared range of ${site.id}`);
      return;
    }
    if (site.kind === "wheel") {
      max = Math.max(max, -min);
      min = -max;
    } else if (min < 0) site.reverse = -min;
    site.travel = max || 0;
    const index = slots.get(site.id)!;
    const joint = joints[index]!;
    joints[index] = { ...joint, axes: [{ ...joint.axes[0]!, range: [min || 0, max || 0] }] };
  }
}
