import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
  IAutoMovieStagedOrder,
  IAutoMovieStagedParted,
} from "@automovie/interface";

import type { IPlayback } from "./IPlayback";
import { holdsAt } from "./holdsAt";
import type { momentWithin } from "./momentWithin";
import { partedDuring } from "./partedDuring";

/**
 * Cut the time wherever a placement, an order, an opening or a relation begins or ends,
 * and list what holds between two cuts. A body begins and ends to exist with a placement.
 *
 * @param computed Bodies that may be needed anywhere in the motion, by number.
 * @param asked Bodies to return, or null when all computed bodies were asked for.
 * @param only The only moment that is read, or `null`. Its section is then the only one.
 */
export function cutSections(
  motion: IAutoMovieStagedMotion,
  computed: readonly boolean[],
  asked: readonly boolean[] | null,
  only: ReturnType<typeof momentWithin> | null = null,
): Pick<IPlayback, "begins" | "sections"> {
  const { start, end } = motion.interval;
  const seconds: Set<number> = new Set([start]);
  const changes = new Map<number, Map<number[], IChanges>>();
  const orders: number[] = [];
  const relations: number[] = [];
  const positions: number[][] = motion.bodies.map(() => []);
  const openings: number[][] = motion.bodies.map(() => []);
  if (only) {
    const { second, side } = only;
    const started = (at: number) => side === "left"
      ? at < second
      : at <= second;
    let begin = start;
    // Orders and placements are disjoint and sorted. A body may have gaps.
    const select = (
      list: readonly { readonly interval: IAutoMovieMotionInterval }[],
    ): number => {
      let low = -1;
      let high = list.length;
      while (high - low > 1) {
        const middle = low + Math.floor((high - low) / 2);
        if (started(list[middle]!.interval.start)) low = middle;
        else high = middle;
      }
      if (low < 0) return -1;
      const { interval } = list[low]!;
      const inside = holdsAt(interval, second, side);
      begin = Math.max(begin, inside ? interval.start : interval.end);
      return inside ? low : -1;
    };
    const order = select(motion.orders);
    if (order >= 0) orders.push(order);
    // Relations may overlap in any order. Keep their declaration order.
    for (const [index, { interval }] of motion.relations.entries()) {
      if (started(interval.start)) begin = Math.max(begin, interval.start);
      if (started(interval.end)) begin = Math.max(begin, interval.end);
      if (
        (interval.start < interval.end ||
        start === end) &&
        holdsAt(interval, second, side)
      )
        relations.push(index);
    }
    const needed = [...(asked ?? computed)];
    const open = needed.flatMap((one, number) => one ? [number] : []);
    for (const number of open) {
      const body = motion.bodies[number]!;
      const index = select(body.placements);
      if (index >= 0) {
        positions[number]!.push(index);
        const one = body.placements[index]!;
        if (one.type === "held" && !needed[one.body]) {
          needed[one.body] = true;
          open.push(one.body);
        }
      }
      for (const [index, entry] of (body.opened ?? []).entries()) {
        if (!started(entry.second)) break;
        begin = Math.max(begin, entry.second);
        openings[number]!.push(index);
      }
    }
    return { begins: Float64Array.of(begin), sections: [section(needed)] };
  }
  for (const [index, order] of motion.orders.entries())
    add(order.interval, orders, index);
  for (const [index, relation] of motion.relations.entries())
    add(relation.interval, relations, index);
  for (const [number, body] of motion.bodies.entries()) {
    if (!computed[number]) continue;
    for (const [index, placement] of body.placements.entries())
      add(placement.interval, positions[number]!, index);
    for (const [index, entry] of (body.opened ?? []).entries())
      at(entry.second, openings[number]!, index, true);
  }
  const cuts: Float64Array = Float64Array.from(seconds).sort((a, b) => a - b);
  const placedBy = new Map(positions.map((row, i) => [row, i] as const));
  const openedBy = new Map(openings.map((row, i) => [row, i] as const));
  let previous: IPlayback["sections"][number] | undefined;
  return {
    begins: cuts,
    sections: Array.from(cuts, (second) => {
      const batch = changes.get(second);
      if (batch) for (const [active, change] of batch) advance(active, change);
      if (!previous) previous = section(computed);
      else if (batch) previous = update(previous, batch);
      return previous;
    }),
  };

  /** A cut changes only the lists it names. Copy a changed list once per cut. */
  function update(
    old: IPlayback["sections"][number],
    batch: ReadonlyMap<number[], IChanges>,
  ): IPlayback["sections"][number] {
    let placements: Int32Array | undefined;
    let parted: (readonly IAutoMovieStagedParted[])[] | undefined;
    let partedLinks: (readonly number[])[] | undefined;
    let opened: (readonly number[])[] | undefined;
    for (const row of batch.keys()) {
      const placed = placedBy.get(row);
      if (placed !== undefined) {
        const index = row[0] ?? -1;
        if (old.placements[placed] === index) continue;
        (placements ??= old.placements.slice())[placed] = index;
        const body = motion.bodies[placed]!;
        const list = index < 0 ? EMPTY_PARTED : partedDuring(body, body.placements[index]!);
        const prior = old.parted[placed]!;
        if (prior.length === list.length && prior.every((item, i) => item === list[i])) continue;
        (parted ??= old.parted.slice())[placed] = list.length ? list : EMPTY_PARTED;
        (partedLinks ??= old.partedLinks.slice())[placed] = list.length
          ? list.map(({ link }) => link) : EMPTY_NUMBERS;
      }
      const number = openedBy.get(row);
      if (number !== undefined)
        (opened ??= old.opened.slice())[number] = row.length
          ? row.map((index) => motion.bodies[number]!.opened![index]!.coupling) : EMPTY_NUMBERS;
    }
    let order: Int32Array = old.order;
    if (batch.has(orders)) {
      order = selectedOrder(computed, placements ?? old.placements);
    } else if (placements && orderMayChange(batch, old.placements, placements, old.order)) {
      const next: Int32Array = selectedOrder(computed, placements);
      if (!sameOrder(order, next)) order = next;
    }
    return {
      placements: placements ?? old.placements,
      parted: parted ?? old.parted,
      partedLinks: partedLinks ?? old.partedLinks,
      opened: opened ?? old.opened,
      order,
      relations: batch.has(relations) ? Int32Array.from(relations) : old.relations,
    };
  }

  function orderMayChange(
    batch: ReadonlyMap<number[], IChanges>,
    previous: Int32Array,
    current: Int32Array,
    order: Int32Array,
  ): boolean {
    for (const row of batch.keys()) {
      const placed = placedBy.get(row);
      if (placed === undefined) continue;
      const before: number = previous[placed]!;
      const after: number = current[placed]!;
      if (before === after) continue;
      if ((before < 0) !== (after < 0)) {
        if (order.includes(placed)) return true;
        const definition: IAutoMovieStagedOrder | undefined = motion.orders[orders[0] ?? -1];
        if (definition?.bodies.includes(placed)) return true;
      }
      if (order.includes(placed)) {
        const oldPlacement = before >= 0 ? motion.bodies[placed]!.placements[before] : undefined;
        const newPlacement = after >= 0 ? motion.bodies[placed]!.placements[after] : undefined;
        if (oldPlacement?.type === "held" || newPlacement?.type === "held")
          return true;
      }
    }
    return false;
  }

  function sameOrder(left: Int32Array, right: Int32Array): boolean {
    if (left.length !== right.length) return false;
    for (let index: number = 0; index < left.length; ++index)
      if (left[index] !== right[index]) return false;
    return true;
  }

  function selectedOrder(
    included: readonly boolean[],
    placements: Int32Array,
  ): Int32Array {
    const order: IAutoMovieStagedOrder | undefined = motion.orders[orders[0] ?? -1];
    if (!order) return new Int32Array(0);
    const active = !only && asked ? [...asked] : null;
    if (active)
      for (let index = order.bodies.length - 1; index >= 0; --index) {
        const body = order.bodies[index]!;
        if (!active[body]) continue;
        const at: number = placements[body]!;
        const placement = at >= 0 ? motion.bodies[body]!.placements[at] : undefined;
        if (placement?.type === "held") active[placement.body] = true;
      }
    const selected = active ?? included;
    return order.bodies.filter((body) => selected[body]! && placements[body]! >= 0);
  }

  function section(
    included: readonly boolean[],
  ): IPlayback["sections"][number] {
    const placements: Int32Array = Int32Array.from(
      positions,
      (active) => active[0] ?? -1,
    );
    const parted: (readonly IAutoMovieStagedParted[])[] = motion.bodies.map(
      (body, number) => {
        const placementIndex: number = placements[number]!;
        if (placementIndex < 0) return EMPTY_PARTED;
        const list = partedDuring(body, body.placements[placementIndex]!);
        return list.length === 0 ? EMPTY_PARTED : list;
      },
    );
    const partedLinks: (readonly number[])[] = parted.map((list) =>
      list.length === 0 ? EMPTY_NUMBERS : list.map(({ link }) => link),
    );
    const opened: (readonly number[])[] = motion.bodies.map((body, number) => {
      if (!included[number] || !body.opened || body.opened.length === 0)
        return EMPTY_NUMBERS;
      return openings[number]!.length === 0 ? EMPTY_NUMBERS
        : openings[number]!.map((index) => body.opened![index]!.coupling);
    });
    return {
      order: selectedOrder(included, placements),
      placements,
      relations: Int32Array.from(relations),
      parted,
      partedLinks,
      opened,
    };
  }

  function add(
    interval: IAutoMovieMotionInterval,
    list: number[],
    index: number,
  ): void {
    const active: boolean = start === end || interval.start < interval.end;
    at(interval.start, list, index, true, active);
    at(interval.end, list, index, false, active && start !== end);
  }

  function at(
    second: number,
    list: number[],
    index: number,
    enter: boolean,
    active = true,
  ): void {
    if (second >= end && second !== start) return;
    if (second >= start) seconds.add(second);
    if (!active) return;
    const key: number = Math.max(start, second);
    let pending = changes.get(key);
    if (!pending) changes.set(key, (pending = new Map()));
    let batch = pending.get(list);
    if (!batch) pending.set(list, (batch = { added: [], removed: new Set() }));
    if (enter) batch.added.push(index);
    else batch.removed.add(index);
  }
}

/** Both the additions and the survivors are already in declaration order. */
interface IChanges {
  readonly added: number[];
  readonly removed: Set<number>;
}

function advance(active: number[], { added, removed }: IChanges): void {
  const previous = active.slice();
  active.length = 0;
  let next: number = 0;
  for (const index of previous) {
    while (next < added.length && added[next]! < index) append(added[next++]!);
    append(index);
  }
  while (next < added.length) append(added[next++]!);

  function append(index: number): void {
    if (!removed.has(index)) active.push(index);
  }
}

const EMPTY_PARTED: readonly IAutoMovieStagedParted[] = [];
const EMPTY_NUMBERS: readonly number[] = [];
