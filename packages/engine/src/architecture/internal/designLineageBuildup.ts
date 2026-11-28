import type {
  IAutoMovieBuildup,
  IAutoMovieDesignLifecycle,
  IAutoMovieDesignLineage,
  IAutoMovieDesignPhase,
  IAutoMovieDesignSubject,
} from "@automovie/interface";

import { AutoMovieEngineText } from "../../text/AutoMovieEngineText";
import { designLineagePhaseOrder } from "./designLineagePhaseOrder";

/*
 * Read a lineage's construction plan as the build-up a film shows.
 *
 * Stages follow designLineagePhaseOrder, the lineage's own deterministic
 * schedule, because a film shows a plan in one time order. That is also why
 * presence here can differ from designLineagePhaseSnapshot on a plan with
 * incomparable branches: once the schedule has completed a branch, the film
 * keeps it standing at a later sibling phase, where the snapshot, which counts
 * only the asked phase's prerequisites, reads it as pending. On a chain plan
 * the two agree at every phase. Removal is strictly after installation in the
 * phase graph, so it is also strictly later in any topological order, and the
 * lifecycle maps onto the build-up's interval without a check of its own.
 *
 * Only subjects of the named graphs become parts, because a lineage also
 * stages identities no scene draws, such as a material layer or an asset. A
 * graph naming no subject throws, so a misspelt graph cannot leave every stage
 * empty.
 */
export function designLineageBuildup(
  lineage: IAutoMovieDesignLineage,
  graphs: readonly string[],
): IAutoMovieBuildup {
  const order: string[] = designLineagePhaseOrder(lineage);
  const missing: string[] = graphs.filter(
    (graph: string): boolean =>
      !lineage.subjects.some(
        (subject: IAutoMovieDesignSubject): boolean => subject.graph === graph,
      ),
  );
  if (missing.length !== 0)
    throw new Error(
      `design lineage "${lineage.id}" has no subject in graph ${missing.map((graph: string): string => `"${graph}"`).join(", ")}`,
    );
  const labels: Map<string, string> = new Map(
    lineage.phases.map((phase: IAutoMovieDesignPhase): [string, string] => [
      phase.id,
      phase.label,
    ]),
  );
  const staged: Set<string> = new Set(
    lineage.subjects
      .filter((subject: IAutoMovieDesignSubject): boolean =>
        graphs.includes(subject.graph),
      )
      .map((subject: IAutoMovieDesignSubject): string => subject.id),
  );
  return {
    stages: order.map(
      (id: string): IAutoMovieBuildup.IStage => ({
        id,
        label: labels.get(id)!,
      }),
    ),
    parts: lineage.lifecycles
      .filter((lifecycle: IAutoMovieDesignLifecycle): boolean =>
        staged.has(lifecycle.subject),
      )
      .map(
        (lifecycle: IAutoMovieDesignLifecycle): IAutoMovieBuildup.IPart => ({
          pattern: lifecycle.subject,
          enters: lifecycle.introducedIn,
          leaves: lifecycle.removedIn,
        }),
      )
      .sort((a: IAutoMovieBuildup.IPart, b: IAutoMovieBuildup.IPart): number =>
        AutoMovieEngineText.compareCodeUnits(a.pattern, b.pattern),
      ),
  };
}
