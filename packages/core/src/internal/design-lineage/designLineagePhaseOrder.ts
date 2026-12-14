import type { IAutoMovieDesignLineage } from "@automovie/interface";

import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { insertSorted } from "./insertSorted";
import { requireValidDesignLineage } from "./requireValidDesignLineage";

export function designLineagePhaseOrder(
  lineage: IAutoMovieDesignLineage,
): string[] {
  requireValidDesignLineage(lineage);
  const waiting: Map<string, number> = new Map();
  const dependents: Map<string, string[]> = new Map();
  const ready: string[] = [];
  for (const phase of lineage.phases) {
    waiting.set(phase.id, phase.requires.length);
    if (phase.requires.length === 0) ready.push(phase.id);
    for (const required of phase.requires) {
      const list: string[] | undefined = dependents.get(required);
      if (list === undefined) dependents.set(required, [phase.id]);
      else list.push(phase.id);
    }
  }
  ready.sort(compareCodeUnits);
  const order: string[] = [];
  while (ready.length !== 0) {
    const next: string = ready.shift()!;
    order.push(next);
    for (const dependent of dependents.get(next) ?? []) {
      const remaining: number = waiting.get(dependent)! - 1;
      waiting.set(dependent, remaining);
      if (remaining === 0) insertSorted(ready, dependent);
    }
  }
  return order;
}
