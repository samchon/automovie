import type { IMovementSource } from "./IMovementSource";
import { heldByPhaseOf } from "./heldByPhaseOf";
import { listCarriers } from "./listCarriers";

/** A held relation can carry a delayed frame in a different phase of the same schedule. */
export function prepareCarriers(
  { staging, schedule }: Pick<IMovementSource, "staging" | "schedule">,
): (phase: number) => ReturnType<typeof listCarriers> {
  let held: ReturnType<typeof heldByPhaseOf> | undefined;
  const phases = new Map<number, ReturnType<typeof listCarriers>>();
  return (phase) => {
    const prior = phases.get(phase);
    if (prior) return prior;
    if (!schedule.phases[phase]!.relations.length) return [];
    if (held === undefined) held = heldByPhaseOf(staging, schedule);
    const result = listCarriers({ staging, schedule, phase }, held);
    phases.set(phase, result);
    return result;
  };
}
