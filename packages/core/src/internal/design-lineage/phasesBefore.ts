import type { IAutoMovieDesignPhase } from "@automovie/interface";

/*
 * Every phase that must complete strictly before the given one, by a
 * breadth-first walk of `requires`. A prerequisite naming no phase is kept but
 * not walked: it is reported on its own path, and walking it further would only
 * repeat that one defect as an ordering complaint. A cycle terminates because
 * each phase is entered once.
 */
export function phasesBefore(
  phasesById: ReadonlyMap<string, IAutoMovieDesignPhase>,
  phase: string,
): Set<string> {
  const before: Set<string> = new Set();
  const queue: string[] = [...(phasesById.get(phase)?.requires ?? [])];
  for (let index: number = 0; index < queue.length; ++index) {
    const current: string = queue[index]!;
    if (before.has(current)) continue;
    before.add(current);
    const next: IAutoMovieDesignPhase | undefined = phasesById.get(current);
    if (next !== undefined) queue.push(...next.requires);
  }
  return before;
}
