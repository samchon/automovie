import {
  type AutoMovieDesignLifecycleRole,
  type AutoMovieDesignPresence,
  type IAutoMovieBuildup,
  type IAutoMovieConstraintViolation,
  type IAutoMovieDerivedArtifact,
  type IAutoMovieDesignChange,
  type IAutoMovieDesignComparison,
  type IAutoMovieDesignDecision,
  type IAutoMovieDesignDifference,
  type IAutoMovieDesignImpact,
  type IAutoMovieDesignIssue,
  type IAutoMovieDesignLifecycle,
  type IAutoMovieDesignLineage,
  type IAutoMovieDesignLineageViewDigest,
  type IAutoMovieDesignPhase,
  type IAutoMovieDesignPhaseSnapshot,
  type IAutoMovieDesignPhaseState,
  type IAutoMovieDesignPoint,
  type IAutoMovieDesignPromotion,
  type IAutoMovieDesignReference,
  type IAutoMovieDesignRevision,
  type IAutoMovieDesignScaleCandidate,
  type IAutoMovieDesignSourceFrame,
  type IAutoMovieDesignSubject,
  type IAutoMovieDesignVariant,
  type IAutoMovieDesignWithholding,
  type IAutoMovieObservedPrimitive,
  type IAutoMoviePromoteDesignObservations,
  type IAutoMovieValidation,
  type IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineRenderTarget } from "../render/AutoMovieEngineRenderTarget";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineArchitecture } from "./AutoMovieEngineArchitecture";

/*
 * Axes no longer than this threshold are returned without normalization.
 */
const AXIS_EPSILON: number = 1e-12;

/*
 * Primitive families that carry promotable metric geometry.
 */
const GEOMETRIC_PRIMITIVES: ReadonlySet<string> = new Set([
  "line",
  "polyline",
  "region",
]);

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
    const first: IAutoMovieDesignLineage["variants"][number] =
      requireDesignVariant(lineage, left);
    const second: IAutoMovieDesignLineage["variants"][number] =
      requireDesignVariant(lineage, right);
    if (first.base !== second.base)
      throw new Error(
        `design lineage "${lineage.id}" cannot compare variant "${left}" of revision "${first.base}" with variant "${right}" of revision "${second.base}"`,
      );
    const leftValues: Map<string, IAutoMovieDesignChange> = keyed(
      first.changes,
    );
    const rightValues: Map<string, IAutoMovieDesignChange> = keyed(
      second.changes,
    );
    const differences: IAutoMovieDesignDifference[] = [];
    for (const key of new Set([...leftValues.keys(), ...rightValues.keys()])) {
      const leftChange: IAutoMovieDesignChange | undefined = leftValues.get(
        key,
      );
      const rightChange: IAutoMovieDesignChange | undefined =
        rightValues.get(key);
      const leftValue: string | null =
        leftChange === undefined ? null : leftChange.value;
      const rightValue: string | null =
        rightChange === undefined ? null : rightChange.value;
      if (leftValue === rightValue) continue;
      const sample: IAutoMovieDesignChange = (leftChange ?? rightChange)!;
      differences.push({
        subject: sample.subject,
        aspect: sample.aspect,
        left: leftValue,
        right: rightValue,
      });
    }
    differences.sort(
      (a: IAutoMovieDesignDifference, b: IAutoMovieDesignDifference): number =>
        AutoMovieEngineText.compareCodeUnits(a.subject, b.subject) ||
        AutoMovieEngineText.compareCodeUnits(a.aspect, b.aspect),
    );
    const touched: Set<string> = new Set(
      [...first.changes, ...second.changes].map(
        (change: IAutoMovieDesignChange): string => change.subject,
      ),
    );
    return {
      revision: first.base,
      left,
      right,
      common: lineage.subjects
        .map((subject: IAutoMovieDesignSubject): string => subject.id)
        .filter((id: string): boolean => !touched.has(id))
        .sort(AutoMovieEngineText.compareCodeUnits),
      differences,
    };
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
    if (frame.scale === null) return null;
    const candidate: IAutoMovieDesignScaleCandidate | undefined =
      frame.scaleCandidates.find(
        (entry: IAutoMovieDesignScaleCandidate): boolean =>
          entry.id === frame.scale,
      );
    return candidate === undefined ? null : candidate.metersPerUnit;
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
    requireValidDesignLineage(lineage);
    return compareDesignVariants(lineage, left, right);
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
    requireValidDesignLineage(lineage);
    const found: IAutoMovieDesignDecision | undefined = lineage.decisions.find(
      (candidate: IAutoMovieDesignDecision): boolean => candidate.id === decision,
    );
    if (found === undefined)
      throw new Error(
        `design lineage "${lineage.id}" has no decision "${decision}"`,
      );
    const options: string[] = [...found.options].sort(
      AutoMovieEngineText.compareCodeUnits,
    );
    const comparisons: IAutoMovieDesignComparison[] = [];
    for (let index: number = 0; index < options.length; ++index)
      for (let other: number = index + 1; other < options.length; ++other)
        comparisons.push(
          compareDesignVariants(lineage, options[index]!, options[other]!),
        );
    return comparisons;
  }

  /**
   * Hash the canonical design lineage with SHA-256.
   *
   * Serialize length-prefixed fields in code-unit order. Asset citations are
   * represented by their valid inputs and recorded digests, independent of
   * citation order. Invalid lineages throw.
   */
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
          ...[...phase.requires].sort(AutoMovieEngineText.compareCodeUnits),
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
          ...[...decision.options].sort(AutoMovieEngineText.compareCodeUnits),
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
          ...[...artifact.inputs].sort(AutoMovieEngineText.compareCodeUnits),
        ),
      ),
    ];
    return AutoMovieEngineRenderTarget.autoMovieRenderDigest(lines.join("\n"));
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
    requireValidDesignLineage(lineage);
    const derivedIds: Set<string> = new Set(
      lineage.derived.map(
        (artifact: IAutoMovieDerivedArtifact): string => artifact.id,
      ),
    );
    const known: Set<string> = new Set([
      ...lineage.subjects.map(
        (subject: IAutoMovieDesignSubject): string => subject.id,
      ),
      ...derivedIds,
    ]);
    for (const id of changed)
      if (!known.has(id))
        throw new Error(
          `design lineage "${lineage.id}" has no identity "${id}" to trace`,
        );
    const dependents: Map<string, string[]> = new Map();
    for (const artifact of lineage.derived)
      for (const input of artifact.inputs) {
        const list: string[] | undefined = dependents.get(input);
        if (list === undefined) dependents.set(input, [artifact.id]);
        else list.push(artifact.id);
      }
    const visited: Set<string> = new Set(changed);
    const queue: string[] = [...visited];
    for (let index: number = 0; index < queue.length; ++index)
      for (const dependent of dependents.get(queue[index]!) ?? [])
        if (!visited.has(dependent)) {
          visited.add(dependent);
          queue.push(dependent);
        }
    const invalidated: string[] = queue
      .filter((id: string): boolean => derivedIds.has(id))
      .sort(AutoMovieEngineText.compareCodeUnits);
    return {
      changed: [...new Set(changed)].sort(AutoMovieEngineText.compareCodeUnits),
      invalidated,
      unaffected: [...derivedIds]
        .filter((id: string): boolean => !visited.has(id))
        .sort(AutoMovieEngineText.compareCodeUnits),
    };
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
    requireValidDesignLineage(lineage);
    const waiting: Map<string, number> = new Map();
    const dependents: Map<string, string[]> = new Map();
    const ready: string[] = [];
    for (const phase of lineage.phases) {
      waiting.set(phase.id, phase.requires.length);
      if (phase.requires.length === 0) ready.push(phase.id);
      for (const required of phase.requires) {
        const list: string[] | undefined = dependents.get(required);
        if (list === undefined) dependents.set(required, [phase.id]);
        else list.push(phase.id);
      }
    }
    ready.sort(AutoMovieEngineText.compareCodeUnits);
    const order: string[] = [];
    while (ready.length !== 0) {
      const next: string = ready.shift()!;
      order.push(next);
      for (const dependent of dependents.get(next) ?? []) {
        const remaining: number = waiting.get(dependent)! - 1;
        waiting.set(dependent, remaining);
        if (remaining === 0) insertSorted(ready, dependent);
      }
    }
    return order;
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
          AutoMovieEngineText.compareCodeUnits(a.subject, b.subject),
      );
    return { phase, states };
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

  /** A record matched to a lineage subject. */
  export interface IRecord {
    /** The lineage subject's id. */
    id: string;
  }

  /** Encode fields as UTF-16 length-prefixed values separated by `|`. */
  export function designLineageRecord(...fields: readonly string[]): string {
    return fields
      .map((field: string): string => `${field.length}:${field}`)
      .join("|");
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
              AutoMovieEngineText.compareCodeUnits(a.subject, b.subject) ||
              AutoMovieEngineText.compareCodeUnits(a.aspect, b.aspect),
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
    const meters: number | null = designFrameScale(frame);
    if (meters === null)
      throw new Error(
        `design frame "${frame.id}" has no settled scale, so source point (${point.x}, ${point.y}) has no world position.`,
      );
    const x: IAutoMovieVector3 = unit(frame.axisX);
    const y: IAutoMovieVector3 = unit(frame.axisY);
    const dx: number = (point.x - frame.anchor.x) * meters;
    const dy: number = (point.y - frame.anchor.y) * meters;
    const mapped: IAutoMovieVector3 = {
      x: frame.origin.x + x.x * dx + y.x * dy,
      y: frame.origin.y + x.y * dx + y.y * dy,
      z: frame.origin.z + x.z * dx + y.z * dy,
    };
    const transform: IAutoMovieDesignSourceFrame["transform"] = frame.transform;
    if (transform === null) return mapped;
    const rotated: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.normalize(transform.rotation),
      {
        x: mapped.x * transform.scale.x,
        y: mapped.y * transform.scale.y,
        z: mapped.z * transform.scale.z,
      },
    );
    return AutoMovieEngineVector3.add(rotated, transform.translation);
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
    const validated: IAutoMovieValidation = AutoMovieEngineArchitecture.validateDesignReference(
      {
        reference: props.reference,
      },
    );
    if (validated.success === false) {
      const first: IAutoMovieConstraintViolation = validated.violations[0]!;
      throw new Error(
        `design reference "${props.reference.id}" is invalid at ${first.path}: ${first.expected}`,
      );
    }
    const floor: number = props.minimumConfidence ?? 1;
    if (floor < 0 || floor > 1)
      throw new Error(
        `design reference "${props.reference.id}" cannot be promoted at confidence floor ${floor}: a floor is within [0, 1].`,
      );

    const reference: IAutoMovieDesignReference = props.reference;
    const frames: Map<string, IAutoMovieDesignSourceFrame> = new Map(
      reference.frames.map(
        (
          frame: IAutoMovieDesignSourceFrame,
        ): [string, IAutoMovieDesignSourceFrame] => [frame.id, frame],
      ),
    );
    const scaled: Set<string> = new Set(
      reference.frames
        .filter(
          (frame: IAutoMovieDesignSourceFrame): boolean =>
            designFrameScale(frame) !== null,
        )
        .map((frame: IAutoMovieDesignSourceFrame): string => frame.id),
    );
    const primitives: Map<string, IAutoMovieObservedPrimitive> = new Map(
      reference.primitives.map(
        (
          primitive: IAutoMovieObservedPrimitive,
        ): [string, IAutoMovieObservedPrimitive] => [primitive.id, primitive],
      ),
    );
    const openIssues: Set<string> = new Set(
      reference.issues
        .filter((issue: IAutoMovieDesignIssue): boolean => issue.open)
        .map((issue: IAutoMovieDesignIssue): string => issue.id),
    );
    const produced: Set<string> = new Set();
    const promotion: IAutoMovieDesignPromotion = {
      promoted: [],
      withheld: [],
      skipped: [],
    };
    for (const analysis of reference.analyses) {
      if (analysis.outcome.success)
        for (const candidate of analysis.outcome.candidates)
          produced.add(candidate);
      else
        promotion.skipped.push({
          analysis: analysis.id,
          status: analysis.outcome.type,
          reason: analysis.outcome.reason,
        });
    }

    for (const candidate of reference.candidates) {
      function withhold(
        reason: IAutoMovieDesignWithholding["reason"],
        detail: string,
      ): void {
        promotion.withheld.push({ candidate: candidate.id, reason, detail });
      }
      if (!produced.has(candidate.id)) {
        withhold(
          "unobserved",
          `Candidate "${candidate.id}" is produced by no analysis whose outcome is "observed".`,
        );
        continue;
      }
      if (candidate.alternatives.length > 0) {
        withhold(
          "ambiguous-candidate",
          `Candidate "${candidate.id}" competes with ${candidate.alternatives.join(", ")}; settle the reading in the building source instead of promoting one arbitrarily.`,
        );
        continue;
      }
      const blocking: string[] = candidate.issues.filter(
        (issue: string): boolean => openIssues.has(issue),
      );
      if (blocking.length > 0) {
        withhold(
          "open-issue",
          `Candidate "${candidate.id}" is blocked by open issue ${blocking.join(", ")}.`,
        );
        continue;
      }
      if (candidate.confidence < floor) {
        withhold(
          "low-confidence",
          `Candidate "${candidate.id}" reads at confidence ${candidate.confidence}, below the required ${floor}.`,
        );
        continue;
      }
      const marks: IAutoMovieObservedPrimitive[] = candidate.primitives.map(
        (id: string): IAutoMovieObservedPrimitive => primitives.get(id)!,
      );
      const ungeometric: IAutoMovieObservedPrimitive | undefined = marks.find(
        (primitive: IAutoMovieObservedPrimitive): boolean =>
          !GEOMETRIC_PRIMITIVES.has(primitive.type),
      );
      if (ungeometric !== undefined) {
        withhold(
          "unsupported-geometry",
          `Candidate "${candidate.id}" reads "${ungeometric.type}" primitive "${ungeometric.id}", which carries no metric outline.`,
        );
        continue;
      }
      const unscaled: IAutoMovieObservedPrimitive | undefined = marks.find(
        (primitive: IAutoMovieObservedPrimitive): boolean =>
          !scaled.has(primitive.frame),
      );
      if (unscaled !== undefined) {
        withhold(
          "unknown-scale",
          `Frame "${unscaled.frame}" has no settled scale, so candidate "${candidate.id}" cannot become metres.`,
        );
        continue;
      }
      promotion.promoted.push({
        candidate: candidate.id,
        semantic: candidate.semantic,
        outlines: marks.map(
          (primitive: IAutoMovieObservedPrimitive): IAutoMovieVector3[] => {
            const frame: IAutoMovieDesignSourceFrame = frames.get(
              primitive.frame,
            )!;
            return primitive.points.map(
              (point: IAutoMovieDesignPoint): IAutoMovieVector3 =>
                designReferenceWorldPoint(frame, point),
            );
          },
        ),
      });
    }
    return promotion;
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
    const found: IAutoMovieDesignVariant | undefined = lineage.variants.find(
      (entry: IAutoMovieDesignVariant): boolean => entry.id === variant,
    );
    if (found === undefined)
      throw new Error(
        `design lineage "${lineage.id}" has no design variant "${variant}"`,
      );
    return found;
  }

  /** Throw with the first violation when a lineage fails validation. */
  export function requireValidDesignLineage(
    lineage: IAutoMovieDesignLineage,
  ): void {
    const validated: IAutoMovieValidation = AutoMovieEngineArchitecture.validateDesignLineage(
      { lineage },
    );
    if (validated.success === false) {
      const first: IAutoMovieConstraintViolation = validated.violations[0]!;
      throw new Error(
        `design lineage "${lineage.id}" is invalid at ${first.path}: ${first.expected}`,
      );
    }
  }
}

/*
 * One variant's changes keyed by subject and aspect.
 */
function keyed(
  changes: readonly IAutoMovieDesignChange[],
): Map<string, IAutoMovieDesignChange> {
  return new Map(
    changes.map(
      (change: IAutoMovieDesignChange): [string, IAutoMovieDesignChange] => [
        AutoMovieEngineDesignLineage.designLineageRecord(
          change.subject,
          change.aspect,
        ),
        change,
      ],
    ),
  );
}

/*
 * A code-unit-sorted copy of one collection, keyed by one string field.
 */
function sortedBy<T>(items: readonly T[], key: (item: T) => string): T[] {
  return [...items].sort((left: T, right: T): number =>
    AutoMovieEngineText.compareCodeUnits(key(left), key(right)),
  );
}

/*
 * Insert one id into a code-unit-sorted list, keeping it sorted.
 */
function insertSorted(sorted: string[], id: string): void {
  let low: number = 0;
  let high: number = sorted.length;
  while (low < high) {
    const middle: number = (low + high) >>> 1;
    if (AutoMovieEngineText.compareCodeUnits(sorted[middle]!, id) < 0)
      low = middle + 1;
    else high = middle;
  }
  sorted.splice(low, 0, id);
}

/*
 * The named phase and every phase that must complete before it, or a thrown
 * `Error` when the lineage declares no such phase.
 */
function reachedPhases(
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

/*
 * Normalize an axis longer than the threshold; otherwise return it unchanged.
 */
function unit(value: IAutoMovieVector3): IAutoMovieVector3 {
  const length: number = Math.hypot(value.x, value.y, value.z);
  if (length <= AXIS_EPSILON) return value;
  return { x: value.x / length, y: value.y / length, z: value.z / length };
}
