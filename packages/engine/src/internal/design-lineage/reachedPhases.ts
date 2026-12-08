import type {
  IAutoMovieDesignLineage,
  IAutoMovieDesignPhase,
} from "@automovie/interface";

/*
 * The named phase and every phase that must complete before it, or a thrown
 * `Error` when the lineage declares no such phase.
 */
export function reachedPhases(
  lineage: IAutoMovieDesignLineage,
  phase: string,
): Set<string> {
  const byId: Map<string, IAutoMovieDesignPhase> = new Map(
    lineage.phases.map(
      (entry: IAutoMovieDesignPhase): [string, IAutoMovieDesignPhase] => [
        entry.id,
        entry,
      ],
    ),
  );
  if (!byId.has(phase))
    throw new Error(
      `design lineage "${lineage.id}" has no construction phase "${phase}"`,
    );
  const reached: Set<string> = new Set([phase]);
  const queue: string[] = [phase];
  for (let index: number = 0; index < queue.length; ++index)
    for (const required of byId.get(queue[index]!)?.requires ?? [])
      if (!reached.has(required)) {
        reached.add(required);
        queue.push(required);
      }
  return reached;
}
