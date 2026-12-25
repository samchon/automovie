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
  const members: Map<number, number[]> = new Map<number, number[]>();
  const before: Map<number, Set<number>> = new Map<number, Set<number>>();
  // A ring has the label of its least slot, so the rings stand in the order of these.
  labels.forEach((ring: number, slot: number): void => {
    members.set(ring, [...(members.get(ring) ?? []), slot]);
    const all: Set<number> = before.get(ring) ?? new Set<number>();
    for (const need of needs[slot]!)
      if (labels[need] !== ring) all.add(labels[need]!);
    before.set(ring, all);
  });
  const waiting: number[] = Array.from(members.keys());
  const places: Map<number, number> = new Map<number, number>();
  while (waiting.length > 0) {
    const next: number = waiting.findIndex((ring: number): boolean =>
      Array.from(before.get(ring)!).every((one: number): boolean =>
        places.has(one),
      ),
    );
    places.set(waiting[next]!, places.size);
    waiting.splice(next, 1);
  }
  return Array.from(
    places.keys(),
    (ring: number): IOrderedRing => ({
      members: members.get(ring)!,
      after: Array.from(before.get(ring)!, (one: number): number => places.get(one)!).sort(
        (a: number, b: number): number => a - b,
      ),
    }),
  );
}
