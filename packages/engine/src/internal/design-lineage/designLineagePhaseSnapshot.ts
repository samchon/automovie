import type {
  AutoMovieDesignLifecycleRole,
  AutoMovieDesignPresence,
  IAutoMovieDesignLifecycle,
  IAutoMovieDesignLineage,
  IAutoMovieDesignPhaseSnapshot,
  IAutoMovieDesignPhaseState,
  IAutoMovieDesignSubject,
} from "@automovie/interface";

import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { reachedPhases } from "./reachedPhases";
import { requireValidDesignLineage } from "./requireValidDesignLineage";

export function designLineagePhaseSnapshot(
  lineage: IAutoMovieDesignLineage,
  phase: string | null,
): IAutoMovieDesignPhaseSnapshot {
  requireValidDesignLineage(lineage);
  const reached: Set<string> =
    phase === null ? new Set() : reachedPhases(lineage, phase);
  const graphs: Map<string, string> = new Map(
    lineage.subjects.map(
      (subject: IAutoMovieDesignSubject): [string, string] => [
        subject.id,
        subject.graph,
      ],
    ),
  );
  const states: IAutoMovieDesignPhaseState[] = lineage.lifecycles
    .map((lifecycle: IAutoMovieDesignLifecycle): IAutoMovieDesignPhaseState => {
      const removed: boolean = lifecycle.removedIn !== null;
      const existing: boolean = lifecycle.introducedIn === null;
      const role: AutoMovieDesignLifecycleRole = existing
        ? removed
          ? "demolished"
          : "retained"
        : removed
          ? "temporary"
          : "new";
      const installed: boolean =
        phase === null ||
        lifecycle.introducedIn === null ||
        reached.has(lifecycle.introducedIn);
      const gone: boolean =
        lifecycle.removedIn !== null &&
        (phase === null || reached.has(lifecycle.removedIn));
      const presence: AutoMovieDesignPresence = gone
        ? "removed"
        : installed
          ? "present"
          : "pending";
      return {
        subject: lifecycle.subject,
        graph: graphs.get(lifecycle.subject)!,
        role,
        presence,
      };
    })
    .sort(
      (a: IAutoMovieDesignPhaseState, b: IAutoMovieDesignPhaseState): number =>
        compareCodeUnits(a.subject, b.subject),
    );
  return { phase, states };
}
