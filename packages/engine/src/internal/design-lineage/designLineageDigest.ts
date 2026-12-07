import type {
  IAutoMovieDerivedArtifact,
  IAutoMovieDesignChange,
  IAutoMovieDesignDecision,
  IAutoMovieDesignLifecycle,
  IAutoMovieDesignLineage,
  IAutoMovieDesignPhase,
  IAutoMovieDesignRevision,
  IAutoMovieDesignSubject,
  IAutoMovieDesignVariant,
} from "@automovie/interface";

import { AutoMovieEngineRenderTarget } from "../../render/AutoMovieEngineRenderTarget";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { designLineageRecord } from "./designLineageRecord";
import { requireValidDesignLineage } from "./requireValidDesignLineage";
import { sortedBy } from "./sortedBy";

export function designLineageDigest(lineage: IAutoMovieDesignLineage): string {
  requireValidDesignLineage(lineage);
  const lines: string[] = [
    designLineageRecord(
      "lineage",
      lineage.id,
      String(lineage.version),
      lineage.head,
    ),
    ...sortedBy(
      lineage.subjects,
      (subject: IAutoMovieDesignSubject): string => subject.id,
    ).map((subject: IAutoMovieDesignSubject): string =>
      designLineageRecord(
        "subject",
        subject.id,
        subject.graph,
        subject.digest ?? "",
      ),
    ),
    ...sortedBy(
      lineage.revisions,
      (revision: IAutoMovieDesignRevision): string => revision.id,
    ).map((revision: IAutoMovieDesignRevision): string =>
      designLineageRecord(
        "revision",
        revision.id,
        revision.parent ?? "",
        revision.digest,
      ),
    ),
    ...sortedBy(
      lineage.phases,
      (phase: IAutoMovieDesignPhase): string => phase.id,
    ).map((phase: IAutoMovieDesignPhase): string =>
      designLineageRecord(
        "phase",
        phase.id,
        phase.label,
        ...[...phase.requires].sort(compareCodeUnits),
      ),
    ),
    ...sortedBy(
      lineage.lifecycles,
      (lifecycle: IAutoMovieDesignLifecycle): string => lifecycle.subject,
    ).map((lifecycle: IAutoMovieDesignLifecycle): string =>
      designLineageRecord(
        "lifecycle",
        lifecycle.subject,
        lifecycle.introducedIn ?? "",
        lifecycle.removedIn ?? "",
      ),
    ),
    ...sortedBy(
      lineage.variants,
      (variant: IAutoMovieDesignVariant): string => variant.id,
    ).flatMap((variant: IAutoMovieDesignVariant): string[] => [
      designLineageRecord("variant", variant.id, variant.label, variant.base),
      ...sortedBy(
        variant.changes,
        (change: IAutoMovieDesignChange): string => change.id,
      ).map((change: IAutoMovieDesignChange): string =>
        designLineageRecord(
          "change",
          variant.id,
          change.id,
          change.subject,
          change.aspect,
          change.value,
          change.rationale,
        ),
      ),
    ]),
    ...sortedBy(
      lineage.decisions,
      (decision: IAutoMovieDesignDecision): string => decision.id,
    ).map((decision: IAutoMovieDesignDecision): string =>
      designLineageRecord(
        "decision",
        decision.id,
        decision.question,
        decision.selected ?? "",
        ...[...decision.options].sort(compareCodeUnits),
      ),
    ),
    ...sortedBy(
      lineage.derived,
      (artifact: IAutoMovieDerivedArtifact): string => artifact.id,
    ).map((artifact: IAutoMovieDerivedArtifact): string =>
      designLineageRecord(
        "derived",
        artifact.id,
        artifact.kind,
        artifact.digest,
        artifact.stamp.revision,
        artifact.stamp.variant ?? "",
        artifact.stamp.phase ?? "",
        artifact.stamp.configuration,
        ...[...artifact.inputs].sort(compareCodeUnits),
      ),
    ),
  ];
  return AutoMovieEngineRenderTarget.autoMovieRenderDigest(lines.join("\n"));
}
