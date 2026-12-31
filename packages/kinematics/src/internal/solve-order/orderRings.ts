import {
  AutoMovieGeometryDependency,
  AutoMovieGeometryPriorityQueueOperations,
} from "@automovie/geometry";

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
  const labels: readonly number[] = AutoMovieGeometryDependency.couple(needs);
  // A ring has the label of its least slot, so the rings stand in the order of these.
  const rings: Map<number, IRing> = new Map();
  labels.forEach((label: number, slot: number): void => {
    const ring: IRing = rings.get(label) ?? { label, members: [], before: new Set(), behind: [], open: 0, place: -1 };
    rings.set(label, ring);
    ring.members.push(slot);
    for (const need of needs[slot]!)
      if (labels[need] !== label) ring.before.add(labels[need]!);
  });
  // A chain always has a single choice. Allocate the heap only when
  // distinct components first become ready at the same time.
  let first: IRing | undefined;
  let others: AutoMovieGeometryPriorityQueueOperations.IBinaryMinHeap<IRing> | undefined;
  function ready(ring: IRing): void {
    if (!first) {
      first = ring;
      return;
    }
    others ??= AutoMovieGeometryPriorityQueueOperations.createBinaryMinHeap<IRing>((a, b) => a.label < b.label);
    if (ring.label < first.label) {
      others.push(first);
      first = ring;
    } else others.push(ring);
  }
  for (const ring of rings.values()) {
    ring.open = ring.before.size;
    if (ring.open === 0) ready(ring);
    for (const label of ring.before) rings.get(label)!.behind.push(ring);
  }
  const ordered: IRing[] = [];
  while (first) {
    const ring: IRing = first;
    first = others?.size() ? others.pop() : undefined;
    ring.place = ordered.length;
    ordered.push(ring);
    for (const next of ring.behind) if (--next.open === 0) ready(next);
  }
  return ordered.map(({ members, before }): IOrderedRing => ({
    members,
    after: Array.from(before, (label: number): number => rings.get(label)!.place).sort(
      (a: number, b: number): number => a - b,
    ),
  }));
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
