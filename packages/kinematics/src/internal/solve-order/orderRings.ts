import { AutoMovieGeometryDependency as Dependency } from "@automovie/geometry";

import type { IOrderedRing } from "./IOrderedRing";

/**
 * Put slots behind those that they need, with each ring as one.
 *
 * Among those that could come next the one with the least slot comes first.
 *
 * @param needs For each slot those that have to come before it.
 */
export function orderRings(
  needs: readonly (readonly number[])[],
): readonly IOrderedRing[] {
  const labels: readonly number[] = Dependency.couple(needs);
  // A ring has the label of its least slot, so the rings stand in the order of these.
  const rings: Map<number, IRing> = new Map();
  labels.forEach((label: number, slot: number): void => {
    const ring: IRing = rings.get(label) ?? { label, members: [], before: new Set(), behind: [], open: 0, place: -1 };
    rings.set(label, ring);
    ring.members.push(slot);
    for (const need of needs[slot]!)
      if (labels[need] !== label) ring.before.add(labels[need]!);
  });
  for (const ring of rings.values()) {
    ring.open = ring.before.size;
    for (const label of ring.before) rings.get(label)!.behind.push(ring);
  }
  // Those that could come next stand with the least slot at the end.
  const free: IRing[] = [...rings.values()].filter(({ open }) => open === 0).reverse();
  const ordered: IRing[] = [];
  for (
    let ring: IRing | undefined = free.pop();
    ring !== undefined;
    ring = free.pop()
  ) {
    ring.place = ordered.length;
    ordered.push(ring);
    for (const next of ring.behind) if (--next.open === 0) insert(free, next);
  }
  return ordered.map(({ members, before }): IOrderedRing => ({
    members,
    after: Array.from(before, (label: number): number => rings.get(label)!.place).sort(
      (a: number, b: number): number => a - b,
    ),
  }));
}

/** Put a ring into a list whose labels fall. */
function insert(free: IRing[], ring: IRing): void {
  let [low, high]: [number, number] = [0, free.length];
  while (low < high) {
    const middle: number = (low + high) >> 1;
    if (free[middle]!.label > ring.label) low = middle + 1;
    else high = middle;
  }
  free.splice(low, 0, ring);
}

/** Slots that need each other. */
interface IRing {
  /** Its least slot. */
  readonly label: number;
  readonly members: number[];

  /** Labels of the rings before it. */
  readonly before: Set<number>;

  /** The rings that need it. */
  readonly behind: IRing[];

  /** How many of those before it have no place yet. */
  open: number;

  /** Its place in the order, or -1. */
  place: number;
}
