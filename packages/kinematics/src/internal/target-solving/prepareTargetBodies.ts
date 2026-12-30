import type { ITimed } from "../leg-solving/ITimed";
import { partStaging } from "../movement-plan/partStaging";

/**
 * Select whole components of the staging, preserving its body numbers.
 * Keep the index for one play only. An undeclared touch may cross the
 * partition, so a play with such a touch keeps the ordinary full read.
 */
export function prepareTargetBodies() {
  type Source = Pick<ITimed, "staging" | "reads" | "touches">;
  let indexed: Pick<Source, "staging" | "reads"> | undefined;
  let bodies: Int32Array[] = [];
  let statements: Int32Array[] = [];
  return (timed: Source, used: ReadonlySet<number>, asked: Iterable<number>): Int32Array | undefined => {
    const { staging, reads } = timed;
    const count = staging.bodies.length;
    if (count < 2 || used.size === count || timed.touches?.length) return undefined;
    if (indexed?.staging !== staging || indexed.reads !== reads) {
      bodies = [];
      statements = [];
      for (const group of partStaging(timed)) {
        for (const body of group.bodies) bodies[body] = group.bodies;
        for (const number of group.statements) statements[number] = group.bodies;
      }
      indexed = { staging, reads };
    }
    const groups = new Set<Int32Array>();
    for (const body of used) {
      const members = bodies[body];
      if (!members || members.length === count) return undefined;
      groups.add(members);
    }
    for (const number of asked) {
      const members = statements[number];
      if (!members || members.length === count) return undefined;
      groups.add(members);
    }
    if (!groups.size) return undefined;
    if (groups.size === 1) return groups.values().next().value;
    const selected: number[] = [];
    for (const members of groups)
      for (const body of members) selected.push(body);
    return selected.length === count ? undefined : Int32Array.from(selected).sort();
  };
}
