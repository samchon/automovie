import type {
  IAutoMovieDesignChange,
  IAutoMovieDesignLineage,
  IAutoMovieDesignLineageViewDigest,
  IAutoMovieDesignPhaseSnapshot,
  IAutoMovieDesignPhaseState,
  IAutoMovieDesignRevision,
  IAutoMovieDesignSubject,
  IAutoMovieDesignVariant,
} from "@automovie/interface";

import { AutoMovieEngineRenderTarget } from "../../render/AutoMovieEngineRenderTarget";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { designLineagePhaseSnapshot } from "./designLineagePhaseSnapshot";
import { designLineageRecord } from "./designLineageRecord";
import { requireDesignVariant } from "./requireDesignVariant";

export function designLineageViewDigest(
  lineage: IAutoMovieDesignLineage,
  view: IAutoMovieDesignLineageViewDigest.IView,
): string {
  const snapshot: IAutoMovieDesignPhaseSnapshot = designLineagePhaseSnapshot(
    lineage,
    view.phase,
  );
  const variant: IAutoMovieDesignVariant | null =
    view.variant === null
      ? null
      : requireDesignVariant(lineage, view.variant);
  const revisionId: string = variant === null ? lineage.head : variant.base;
  const revision: IAutoMovieDesignRevision = lineage.revisions.find(
    (candidate: IAutoMovieDesignRevision): boolean =>
      candidate.id === revisionId,
  )!;
  const digests: Map<string, string> = new Map(
    lineage.subjects.map(
      (subject: IAutoMovieDesignSubject): [string, string] => [
        subject.id,
        subject.digest ?? "",
      ],
    ),
  );
  const applied: IAutoMovieDesignChange[] =
    variant === null
      ? []
      : [...variant.changes].sort(
          (a: IAutoMovieDesignChange, b: IAutoMovieDesignChange): number =>
            compareCodeUnits(a.subject, b.subject) ||
            compareCodeUnits(a.aspect, b.aspect),
        );
  const lines: string[] = [
    designLineageRecord(
      "view",
      lineage.id,
      revision.id,
      revision.digest,
      variant === null ? "" : variant.id,
      view.phase ?? "",
    ),
    ...applied.map((change: IAutoMovieDesignChange): string =>
      designLineageRecord("apply", change.subject, change.aspect, change.value),
    ),
    ...snapshot.states.map((state: IAutoMovieDesignPhaseState): string =>
      designLineageRecord(
        "state",
        state.subject,
        state.graph,
        state.role,
        state.presence,
        digests.get(state.subject)!,
      ),
    ),
  ];
  return AutoMovieEngineRenderTarget.autoMovieRenderDigest(lines.join("\n"));
}
