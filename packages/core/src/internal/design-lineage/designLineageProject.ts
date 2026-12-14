import type {
  AutoMovieDesignPresence,
  IAutoMovieDesignLineage,
  IAutoMovieDesignPhaseSnapshot,
  IAutoMovieDesignPhaseState,
} from "@automovie/interface";

import { designLineagePhaseSnapshot } from "./designLineagePhaseSnapshot";

export function designLineageProject<T extends { id: string }>(
  lineage: IAutoMovieDesignLineage,
  phase: string | null,
  records: readonly T[],
): T[] {
  const snapshot: IAutoMovieDesignPhaseSnapshot = designLineagePhaseSnapshot(
    lineage,
    phase,
  );
  const presence: Map<string, AutoMovieDesignPresence> = new Map(
    snapshot.states.map(
      (
        state: IAutoMovieDesignPhaseState,
      ): [string, AutoMovieDesignPresence] => [state.subject, state.presence],
    ),
  );
  return records.filter((entry: T): boolean => {
    const state: AutoMovieDesignPresence | undefined = presence.get(entry.id);
    return state === undefined || state === "present";
  });
}
