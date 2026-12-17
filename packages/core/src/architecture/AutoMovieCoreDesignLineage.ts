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
export namespace AutoMovieCoreDesignLineage {
  /**
   * Compare two variants of an admitted lineage on their shared base.
   *
   * A missing variant or different base revisions throw. A null side retains
   * the base value. Differences sort by subject and aspect in code-unit order.
   * Unchanged subject IDs also sort by code unit.
   *
   * @param lineage A lineage `validateDesignLineage` accepts.
   * @param left Id of the variant reported on the `left` side.
   * @param right Id of the variant reported on the `right` side.
   * @returns The shared revision, both ids, the untouched subjects, and every
   *   differing (subject, aspect) pair.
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
   *
   * @param frame Source frame whose settled scale is read.
   * @returns Metres per source unit, or null when the scale is unsettled.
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
   *
   * @param lineage Lineage whose phases and lifecycles are read.
   * @param graphs Graph names whose subjects are drawn parts, such as
   *   `element`.
   * @returns The build-up `AutoMovieCoreBuildup.resolve` answers per stage.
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
   *
   * @param lineage Lineage holding both alternatives.
   * @param left Id of the variant reported on the `left` side.
   * @param right Id of the variant reported on the `right` side.
   * @returns The shared revision, both ids, the untouched subjects, and every
   *   differing (subject, aspect) pair.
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
   *
   * @param lineage Lineage declaring the decision.
   * @param decision Id of the decision whose options are compared.
   * @returns One comparison per unordered option pair, k(k-1)/2 for k options.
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
   *
   * @param lineage Lineage to digest.
   * @returns A `sha256:` digest of the canonical serialization; an invalid
   *   lineage throws an `Error` instead.
   */
  export function designLineageDigest(
    lineage: IAutoMovieDesignLineage,
  ): string {
    return designLineageDigestOwner(lineage);
  }

  /**
   * Trace changed identities to the derived artifacts they invalidate.
   *
   * A changed artifact is invalidated itself. Return deduplicated, sorted
   * changed, invalidated and untouched IDs. Invalid lineages or unknown
   * changed IDs throw.
   *
   * @param lineage Lineage whose `derived` inputs define the edges.
   * @param changed Subject or derived-artifact ids that changed.
   * @returns The changed ids, the derived artifacts they reach, and every other
   *   derived artifact.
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
   *
   * @param lineage Lineage whose phases are ordered.
   * @returns Every phase id, prerequisites first, ties broken by lowest id.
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
   *
   * @param lineage Lineage whose lifecycles are read.
   * @param phase Construction phase id, or null for the completed work.
   * @returns The phase and one state per lifecycle.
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
   *
   * @param lineage Lineage whose lifecycles decide presence.
   * @param phase Construction phase id, or null for the completed work.
   * @param records Records matched to lineage subjects by `id`.
   * @returns A new array of the same record objects, filtered.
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

  /**
   * Encode fields as UTF-16 length-prefixed values separated by `|`.
   *
   * @param fields The fields of one record, in their canonical order.
   * @returns The length-prefixed line.
   */
  export function designLineageRecord(...fields: readonly string[]): string {
    return designLineageRecordOwner(...fields);
  }

  /**
   * Hash one recorded revision, alternative and phase view with SHA-256.
   *
   * A null variant selects the unchanged head. A null phase selects the
   * completed work. The digest uses subject records and their recorded
   * digests. Invalid or undeclared inputs throw.
   *
   * @param lineage Lineage the view is taken from.
   * @param view Variant id or null for the head, and phase id or null for the
   *   completed work.
   * @returns The view's `sha256:` digest.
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
   *
   * @param frame Frame the point was read in.
   * @param point Source-space point in the frame's own units.
   * @returns World position in metres.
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
   *
   * @param props.reference Observed reference whose candidates are judged.
   * @param props.minimumConfidence Inclusive confidence floor, default `1`.
   * @returns The promoted, withheld and skipped readings.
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
   *
   * @param lineage Lineage holding the variant.
   * @param variant Id of the variant to resolve.
   * @returns The lineage's own variant record, not a copy.
   */
  export function requireDesignVariant(
    lineage: IAutoMovieDesignLineage,
    variant: string,
  ): IAutoMovieDesignVariant {
    return requireDesignVariantOwner(lineage, variant);
  }

  /**
   * Throw with the first violation when a lineage fails validation.
   *
   * @param lineage Lineage record to check.
   */
  export function requireValidDesignLineage(
    lineage: IAutoMovieDesignLineage,
  ): void {
    requireValidDesignLineageOwner(lineage);
  }
}
