import type {
  IAutoMovieBuildup,
  IAutoMovieDesignLifecycle,
  IAutoMovieDesignLineage,
  IAutoMovieDesignPhase,
  IAutoMovieDesignSubject,
} from "@automovie/interface";

import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { designLineagePhaseOrder } from "./designLineagePhaseOrder";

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
        compareCodeUnits(a.pattern, b.pattern),
      ),
  };
}
