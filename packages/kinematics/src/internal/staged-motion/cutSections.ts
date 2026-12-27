import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
  IAutoMovieStagedOrder,
  IAutoMovieStagedParted,
  IAutoMovieStagedPlacement,
} from "@automovie/interface";

import type { IPlayback } from "./IPlayback";
import { locatePiece } from "./locatePiece";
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
  for (const [index, order] of motion.orders.entries()) add(order.interval, orders, index);
  for (const [index, relation] of motion.relations.entries()) add(relation.interval, relations, index);
  for (const [number, body] of motion.bodies.entries()) {
    if (!computed[number]) continue;
    for (const [index, placement] of body.placements.entries())
      add(placement.interval, positions[number]!, index);
    for (const [index, entry] of (body.opened ?? []).entries())
      at(entry.second, openings[number]!, index, true);
  }
  const cuts: Float64Array = Float64Array.from(seconds).sort((a, b) => a - b);
  const section: number = only === null ? -1 : locatePiece(cuts, cuts.length, only.second, only.side);
  const begins: Float64Array = section < 0 ? cuts : cuts.subarray(section, section + 1);
  return {
    begins,
    sections: Array.from(begins, (second) => {
      if (section < 0) {
        for (const [active, change] of changes.get(second) ?? []) advance(active, change);
      } else {
        // A sparse read needs no history of the intervening sections.
        const holds = (one: IAutoMovieMotionInterval): boolean =>
          one.start <= second && (one.end > second || start === end);
        const order: number = motion.orders.findIndex((one) => holds(one.interval));
        if (order >= 0) orders.push(order);
        for (const [index, relation] of motion.relations.entries())
          if (holds(relation.interval)) relations.push(index);
        for (const [number, body] of motion.bodies.entries()) {
          if (!computed[number]) continue;
          const placement: number = body.placements.findIndex((one) => holds(one.interval));
          if (placement >= 0) positions[number]!.push(placement);
          for (const [index, entry] of (body.opened ?? []).entries())
            if (entry.second <= second) openings[number]!.push(index);
        }
      }
      const order: IAutoMovieStagedOrder | undefined = motion.orders[orders[0] ?? -1];
      const placements: Int32Array = Int32Array.from(positions, (active) => active[0] ?? -1);
      // A holder precedes everything it holds. Following that order backwards
      // visits each requested body's current chain before filtering the order.
      const active: boolean[] | null = asked && order ? [...asked] : null;
      if (active && order)
        for (let index: number = order.bodies.length - 1; index >= 0; --index) {
          const body: number = order.bodies[index]!;
          if (!active[body]) continue;
          const placement: IAutoMovieStagedPlacement | undefined = motion.bodies[body]!.placements[placements[body]!];
          if (placement?.type === "held") active[placement.body] = true;
        }
      const selected: readonly boolean[] = active ?? computed;
      const parted: (readonly IAutoMovieStagedParted[])[] = motion.bodies.map((body, number) => {
        const placementIndex: number = placements[number]!;
        if (placementIndex < 0) return EMPTY_PARTED;
        const list = partedDuring(body, body.placements[placementIndex]!);
        return list.length === 0 ? EMPTY_PARTED : list;
      });
      const partedLinks: (readonly number[])[] = parted.map((list) =>
        list.length === 0 ? EMPTY_NUMBERS : list.map(({ link }) => link),
      );
      const opened: (readonly number[])[] = motion.bodies.map((body, number) => {
        if (!computed[number] || !body.opened || body.opened.length === 0)
          return EMPTY_NUMBERS;
        return openings[number]!.length === 0 ? EMPTY_NUMBERS
          : openings[number]!.map((index) => body.opened![index]!.coupling);
      });
      return {
        order: order
          ? order.bodies.filter((body: number): boolean => selected[body]!)
          : new Int32Array(0),
        placements,
        relations: Int32Array.from(relations),
        parted,
        partedLinks,
        opened,
      };
    }),
  };

  function add(interval: IAutoMovieMotionInterval, list: number[], index: number): void {
    const active: boolean = start === end || interval.start < interval.end;
    at(interval.start, list, index, true, active);
    at(interval.end, list, index, false, active && start !== end);
  }

  function at(second: number, list: number[], index: number, enter: boolean, active = true): void {
    if (second >= end && second !== start) return;
    if (second >= start) seconds.add(second);
    if (only || !active) return;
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
