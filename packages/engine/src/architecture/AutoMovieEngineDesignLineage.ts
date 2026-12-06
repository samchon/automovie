import type {
  IAutoMovieBuildup,
  IAutoMovieDesignComparison,
  IAutoMovieDesignImpact,
  IAutoMovieDesignLineage,
  IAutoMovieDesignLineageViewDigest,
  IAutoMovieDesignPhaseSnapshot,
  IAutoMovieDesignPoint,
  IAutoMovieDesignPromotion,
  IAutoMovieDesignSourceFrame,
  IAutoMovieDesignVariant,
  IAutoMoviePromoteDesignObservations,
  IAutoMovieVector3,
} from "@automovie/interface";

import { compareDesignVariants as compareDesignVariantsOwner } from "../internal/design-lineage/compareDesignVariants";
import { designFrameScale as designFrameScaleOwner } from "../internal/design-lineage/designFrameScale";
import { designLineageBuildup as designLineageBuildupOwner } from "../internal/design-lineage/designLineageBuildup";
import { designLineageCompare as designLineageCompareOwner } from "../internal/design-lineage/designLineageCompare";
import { designLineageDecisionComparisons as designLineageDecisionComparisonsOwner } from "../internal/design-lineage/designLineageDecisionComparisons";
import { designLineageDigest as designLineageDigestOwner } from "../internal/design-lineage/designLineageDigest";
import { designLineageImpact as designLineageImpactOwner } from "../internal/design-lineage/designLineageImpact";
import { designLineagePhaseOrder as designLineagePhaseOrderOwner } from "../internal/design-lineage/designLineagePhaseOrder";
import { designLineagePhaseSnapshot as designLineagePhaseSnapshotOwner } from "../internal/design-lineage/designLineagePhaseSnapshot";
import { designLineageProject as designLineageProjectOwner } from "../internal/design-lineage/designLineageProject";
import { designLineageRecord as designLineageRecordOwner } from "../internal/design-lineage/designLineageRecord";
import { designLineageViewDigest as designLineageViewDigestOwner } from "../internal/design-lineage/designLineageViewDigest";
import { designReferenceWorldPoint as designReferenceWorldPointOwner } from "../internal/design-lineage/designReferenceWorldPoint";
import { promoteDesignObservations as promoteDesignObservationsOwner } from "../internal/design-lineage/promoteDesignObservations";
import { requireDesignVariant as requireDesignVariantOwner } from "../internal/design-lineage/requireDesignVariant";
import { requireValidDesignLineage as requireValidDesignLineageOwner } from "../internal/design-lineage/requireValidDesignLineage";

/** Public operations for Auto Movie Engine Design Lineage. */
export namespace AutoMovieEngineDesignLineage {
  /**
   * Compare two variants of an admitted lineage on their shared base.
   *
   * A missing variant or different base revisions throw. A null side retains
   * the base value. Differences sort by subject and aspect in code-unit order.
   * Unchanged subject IDs also sort by code unit.
   */
  export function compareDesignVariants(
    lineage: IAutoMovieDesignLineage,
    left: string,
    right: string,
  ): IAutoMovieDesignComparison {
    return compareDesignVariantsOwner(lineage, left, right);
  }

  /**
   * Read the settled metres per source unit.
   *
   * The first candidate with the selected ID wins. An unset or missing
   * selection returns `null` .
   */
  export function designFrameScale(
    frame: IAutoMovieDesignSourceFrame,
  ): number | null {
    return designFrameScaleOwner(frame);
  }

  /**
   * Convert selected lifecycle graphs into a film build-up.
   *
   * Use the stable subject ID for part matching and deterministic phase order
   * for stages. A completed sibling phase remains in the film while a phase
   * snapshot sees only prerequisites. Invalid lineages or absent selected
   * graphs throw.
   */
  export function designLineageBuildup(
    lineage: IAutoMovieDesignLineage,
    graphs: readonly string[],
  ): IAutoMovieBuildup {
    return designLineageBuildupOwner(lineage, graphs);
  }

  /**
   * Validate a lineage and compare two variants on their shared revision.
   *
   * Null on either side retains the base value. Differences sort by subject
   * and aspect in code-unit order. An invalid lineage, missing variant or
   * different base revisions throw.
   */
  export function designLineageCompare(
    lineage: IAutoMovieDesignLineage,
    left: string,
    right: string,
  ): IAutoMovieDesignComparison {
    return designLineageCompareOwner(lineage, left, right);
  }

  /**
   * Compare each unordered pair of a decision's options.
   *
   * Order pairs and their sides by option ID. Validate the lineage once. A
   * missing decision, invalid lineage or different base revisions throw.
   */
  export function designLineageDecisionComparisons(
    lineage: IAutoMovieDesignLineage,
    decision: string,
  ): IAutoMovieDesignComparison[] {
    return designLineageDecisionComparisonsOwner(lineage, decision);
  }

  /**
   * Hash the canonical design lineage with SHA-256.
   *
   * Serialize length-prefixed fields in code-unit order. Asset citations are
   * represented by their valid inputs and recorded digests, independent of
   * citation order. Invalid lineages throw.
   */
  export function designLineageDigest(lineage: IAutoMovieDesignLineage): string {
    return designLineageDigestOwner(lineage);
  }

  /**
   * Trace changed identities to the derived artifacts they invalidate.
   *
   * A changed artifact is invalidated itself. Return deduplicated, sorted
   * changed, invalidated and untouched IDs. Invalid lineages or unknown
   * changed IDs throw.
   */
  export function designLineageImpact(
    lineage: IAutoMovieDesignLineage,
    changed: readonly string[],
  ): IAutoMovieDesignImpact {
    return designLineageImpactOwner(lineage, changed);
  }

  /**
   * Order phases after their prerequisites, breaking ties by lowest ID.
   *
   * Use code-unit order for ties. Invalid, cyclic, or unresolved phase plans
   * throw.
   */
  export function designLineagePhaseOrder(
    lineage: IAutoMovieDesignLineage,
  ): string[] {
    return designLineagePhaseOrderOwner(lineage);
  }

  /**
   * Read lifecycle role and presence after one phase.
   *
   * A phase sees itself and its transitive prerequisites. A null phase sees
   * the completed work. Sort by subject ID. Invalid lineages or unknown phases
   * throw.
   */
  export function designLineagePhaseSnapshot(
    lineage: IAutoMovieDesignLineage,
    phase: string | null,
  ): IAutoMovieDesignPhaseSnapshot {
    return designLineagePhaseSnapshotOwner(lineage, phase);
  }

  /**
   * Keep present or undeclared records in their input order.
   *
   * Match by stable ID and retain record identity. A null phase means the
   * completed work, with the same admission as
   * {@link designLineagePhaseSnapshot} .
   */
  export function designLineageProject<T extends { id: string }>(
    lineage: IAutoMovieDesignLineage,
    phase: string | null,
    records: readonly T[],
  ): T[] {
    return designLineageProjectOwner(lineage, phase, records);
  }

  /** A record matched to a lineage subject. */
  export interface IRecord {
    /** The lineage subject's id. */
    id: string;
  }

  /** Encode fields as UTF-16 length-prefixed values separated by `|`. */
  export function designLineageRecord(...fields: readonly string[]): string {
    return designLineageRecordOwner(...fields);
  }

  /**
   * Hash one recorded revision, alternative and phase view with SHA-256.
   *
   * A null variant selects the unchanged head. A null phase selects the
   * completed work. The digest uses subject records and their recorded
   * digests. Invalid or undeclared inputs throw.
   */
  export function designLineageViewDigest(
    lineage: IAutoMovieDesignLineage,
    view: IAutoMovieDesignLineageViewDigest.IView,
  ): string {
    return designLineageViewDigestOwner(lineage, view);
  }

  /**
   * Map a source-space point to world metres using the frame's settled scale.
   *
   * Normalize frame axes without removing skew and apply the optional
   * placement. Unsettled scale throws. Use admitted axes; finite inputs can
   * still overflow.
   */
  export function designReferenceWorldPoint(
    frame: IAutoMovieDesignSourceFrame,
    point: IAutoMovieDesignPoint,
  ): IAutoMovieVector3 {
    return designReferenceWorldPointOwner(frame, point);
  }

  /**
   * Promote eligible observed candidates to world-metre outlines.
   *
   * Require observed analysis, an unambiguous candidate, no open issue, the
   * inclusive confidence floor, supported geometry and settled scale in that
   * order. Report the first failure and skip non-observed analyses. Preserve
   * declaration order.
   *
   * The floor defaults to `1` . An invalid reference or floor outside `[0, 1]`
   * throws.
   */
  export function promoteDesignObservations(
    props: IAutoMoviePromoteDesignObservations.IProps,
  ): IAutoMovieDesignPromotion {
    return promoteDesignObservationsOwner(props);
  }

  /**
   * Read the first declared variant with the given ID.
   *
   * Returns the owned record. A missing variant throws.
   */
  export function requireDesignVariant(
    lineage: IAutoMovieDesignLineage,
    variant: string,
  ): IAutoMovieDesignVariant {
    return requireDesignVariantOwner(lineage, variant);
  }

  /** Throw with the first violation when a lineage fails validation. */
  export function requireValidDesignLineage(
    lineage: IAutoMovieDesignLineage,
  ): void {
    requireValidDesignLineageOwner(lineage);
  }
}
