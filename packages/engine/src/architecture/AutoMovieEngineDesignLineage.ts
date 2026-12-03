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
   * Compare two alternatives of a lineage the caller has already validated.
   *
   * This is the comparison {@link designLineageCompare} and
   * {@link designLineageDecisionComparisons} answer with after their own single
   * validation, so a decision with many options validates once rather than once
   * per pair. It assumes a valid lineage: a change keyed twice on one subject
   * and aspect is a contradiction validation refuses, and here the later change
   * would win.
   *
   * Variants on different base revisions, or an unknown variant id, throw an
   * `Error`. A difference whose `left` or `right` is null means that
   * alternative leaves the aspect at the base revision. Differences are ordered
   * by subject and then aspect in UTF-16 code-unit order, and `common` lists,
   * in the same order, every lineage subject neither alternative changes.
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
   * The metres-per-unit a frame has actually settled on, or null.
   *
   * Returns `metersPerUnit` of the scale candidate whose id equals
   * `frame.scale`. Null means no world position exists for the frame's points:
   * either the author left `scale` null because the scale is unknown, or
   * `scale` names an id no candidate carries, which `validateDesignReference`
   * refuses. The first candidate with the id wins.
   *
   * @param frame Source frame whose settled scale is read.
   * @returns Metres per source unit, or null when the scale is unsettled.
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
   * Read a lineage's construction plan as the build-up a film shows.
   *
   * Stages are {@link designLineagePhaseOrder}, each with its phase's label.
   * Parts are the lifecycles of the subjects whose `graph` is listed, in
   * code-unit order of subject id; each part's pattern is the subject id, so it
   * matches the scene object with that id wherever it sits, by its name or by
   * the stable id a display name replaced, and it enters at `introducedIn` and
   * leaves at `removedIn`.
   *
   * A film shows the plan in that one order, so on a plan with incomparable
   * branches a branch the schedule has already completed still stands at a
   * later sibling phase, where {@link designLineagePhaseSnapshot} reads it as
   * `pending`. On a chain plan both agree at every phase.
   *
   * An invalid lineage, or a listed graph that holds no subject of the lineage,
   * throws an `Error`.
   *
   * @param lineage Lineage whose phases and lifecycles are read.
   * @param graphs Graph names whose subjects are drawn parts, such as
   *   `element`.
   * @returns The build-up `AutoMovieEngineBuildup.resolve` answers per stage.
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
   * Compare two alternatives on the revision they share.
   *
   * Every difference names one subject id both schemes carry, which is the
   * proof that comparing alternatives did not fork the building. Alternatives
   * on different base revisions are refused rather than compared, because the
   * differences would then mix the two schemes with everything the revision
   * changed underneath them.
   *
   * A difference whose `left` or `right` is null means that alternative leaves
   * the aspect at the base revision. Differences are ordered by subject and
   * then aspect in UTF-16 code-unit order, and `common` lists, in the same
   * order, every lineage subject neither alternative changes. The lineage is
   * validated first, and an invalid lineage, an unknown variant id, or two
   * variants on different base revisions throws an `Error`.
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
    requireValidDesignLineage(lineage);
    return compareDesignVariants(lineage, left, right);
  }

  /**
   * Compare every pair of alternatives one decision holds open.
   *
   * Pairs come out in ascending option order so a three-way study reads the
   * same way twice. A settled decision is compared exactly like an open one:
   * the rejected schemes are still on the record, and the reason a choice was
   * made is the comparison that produced it.
   *
   * Each pair puts the lower option id on the left and is the same comparison
   * {@link designLineageCompare} answers for it. The lineage is validated once
   * for the whole decision. An invalid lineage, a decision id the lineage does
   * not declare, or options on different base revisions throws an `Error`.
   *
   * @param lineage Lineage declaring the decision.
   * @param decision Id of the decision whose options are compared.
   * @returns One comparison per unordered option pair, k(k-1)/2 for k options.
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
   * Digest the whole lineage record.
   *
   * Serialization is length-prefixed and sorted by code unit, never by locale
   * and never in authoring order, so the same authored lineage digests
   * identically on Windows and POSIX and after any reshuffle of its arrays.
   * Every separator is written here rather than taken from the platform, which
   * is why no newline convention can reach the bytes.
   *
   * Every field of the lineage, its subjects, revisions, phases, lifecycles,
   * variants with their changes, decisions and derived artifacts is serialized,
   * except a derived artifact's asset citations: on a valid lineage a citation
   * exists for exactly the inputs that carry imported bytes, at exactly the
   * digests those subjects declare, so both facts are already in the subject
   * and derived lines. Citation facts are derivable; citation ordering is
   * ignored even though a valid record can reorder that array.
   *
   * @param lineage Lineage to digest.
   * @returns A `sha256:` digest of the canonical serialization; an invalid
   *   lineage throws an `Error` instead.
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
   * Name exactly the derived artifacts a set of changed identities invalidates.
   *
   * Impact walks the declared derivation edges backwards, so changing one
   * opening reaches the wall mesh cut around it, the finish pieces cut to that
   * wall, the door leaf hosted in it, the schedule line counting them, and the
   * render that drew them, and reaches nothing else. The untouched artifacts
   * are returned beside the invalidated ones because "only these" is a claim
   * about the complement, and a report naming one side alone cannot be
   * checked.
   *
   * A changed derived artifact counts as invalidated itself. All three lists
   * are deduplicated and sorted by code unit. An invalid lineage, or a changed
   * id that is neither a declared subject nor a derived artifact, throws an
   * `Error`.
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
   * Order the construction plan deterministically.
   *
   * The plan is a graph, so many orders satisfy it and the authoring order is
   * not one of them: reordering a source array must not reorder a schedule. Of
   * the phases whose prerequisites are all emitted, the one with the lowest id
   * in code-unit order is taken next, which makes the answer a function of the
   * plan alone.
   *
   * Returns every phase id once, each after all of its `requires`. An invalid
   * lineage, including a cyclic plan or a prerequisite naming no phase, throws
   * an `Error` before ordering.
   *
   * @param lineage Lineage whose phases are ordered.
   * @returns Every phase id, prerequisites first, ties broken by lowest id.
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
   * Report every declared subject's role and presence once a phase completes.
   *
   * This exists so a phased scene, drawing, schedule, and render can read one
   * answer instead of computing "what is standing" four times, because four
   * computations are four chances to disagree and a demolition drawing that
   * contradicts the demolition render is worse than neither existing.
   *
   * None of those four reads it. The callers are {@link designLineageProject}
   * and {@link designLineageViewDigest} in this package and the test suite; no
   * compiled scene, derived drawing, derived schedule, or draw list is filtered
   * by it. The four cannot disagree because none of them asks, which is not the
   * same property.
   *
   * A null phase asks for the completed work: everything the plan ever removes
   * is gone and everything else stands. That is also the only sensible answer
   * for a lineage that records alternatives without recording a construction
   * sequence.
   *
   * A subject's role comes from its whole lifecycle (`retained`, `demolished`,
   * `new`, `temporary`) and its presence from the named phase: `present` once
   * its introducing phase is reached, `removed` once its removing phase is
   * reached, `pending` before either. A phase counts as reached when it is the
   * named phase or one of its transitive prerequisites. One state is reported
   * per lifecycle, sorted by subject id in code-unit order. An invalid lineage
   * or an undeclared phase id throws an `Error`.
   *
   * @param lineage Lineage whose lifecycles are read.
   * @param phase Construction phase id, or null for the completed work.
   * @returns The phase and one state per lifecycle.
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
   * Keep only the records that stand at one phase.
   *
   * The filter is generic over anything carrying a stable id, which is the
   * whole mechanism: a set piece list, a drawing's element filter, a schedule,
   * and a render's draw list can be phased by this one call rather than by four
   * reimplementations of the same question.
   *
   * None of the four is phased by it today. Its only caller is the test suite,
   * so nothing here holds a compiled artifact to a phase, and the drift this
   * signature is shaped to prevent is prevented by nobody. Wiring the builder's
   * scene nodes, the derived drawing's element filter, the schedule, and the
   * draw list through this call is what would turn the paragraph above into a
   * property of the pipeline.
   *
   * An id this lineage never declared passes through untouched. A partially
   * annotated production must not be silently emptied by adding a phase plan
   * for one wing, and {@link validateDesignLineageBinding} is where a typo is
   * caught instead.
   *
   * Records keep their input order and identity; only those whose subject is
   * `pending` or `removed` at the phase are dropped. A null phase asks for the
   * completed work, as {@link designLineagePhaseSnapshot} defines it, whose
   * refusals this call inherits.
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

  /**
   * Serialize fields into one digest line no authored text can forge.
   *
   * Each field is written as its UTF-16 length, a colon and the field itself,
   * and fields are joined by `|`. Because every field carries its own length, a
   * `|` or `:` inside authored text cannot be read as a boundary, so two
   * different field lists never produce the same line. Lines are later joined
   * by `\n`, which the length prefix also protects.
   *
   * @param fields The fields of one record, in their canonical order.
   * @returns The length-prefixed line.
   */
  export function designLineageRecord(...fields: readonly string[]): string {
    return fields
      .map((field: string): string => `${field.length}:${field}`)
      .join("|");
  }

  /**
   * Digest one view of the design: a revision, an alternative, and a phase.
   *
   * This recorded view is a replay handle for derived artifacts. Equal
   * serialized alternative/phase views hash equally; alternative identity and
   * recorded subject digests enter the serialization. The function reads
   * recorded digests rather than asset bytes and makes no collision-free
   * identity guarantee.
   *
   * A null `variant` digests the head revision with no changes applied; a
   * variant digests its own base revision and its changes, ordered by subject
   * and aspect in code-unit order. A null `phase` digests the completed work.
   * Every subject state the phase snapshot reports is included with the
   * subject's own content digest. Returns a `sha256:` digest; an invalid
   * lineage, an undeclared phase, or an unknown variant id throws an `Error`.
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
   * Map one source-space point onto world metres through its frame.
   *
   * With `s` the settled metres-per-unit, the point becomes `origin` plus
   * normalized `axisX` times `(x - anchor.x) * s` plus normalized `axisY` times
   * `(y - anchor.y) * s`. Optional placement applies scale, normalized
   * rotation, then translation. Non-orthogonal axes retain their skew. An axis
   * no longer than `1e-12` is used unchanged: only a zero axis removes its
   * coordinate contribution; `validateDesignReference` refuses these short
   * axes. Finite inputs can still overflow intermediate subtraction, length or
   * multiplication, so this mapping does not certify a finite result.
   *
   * Throws an `Error` when the frame's scale is unsettled: producing a number
   * there is the exact failure this whole graph exists to prevent.
   *
   * @param frame Frame the point was read in.
   * @param point Source-space point in the frame's own units.
   * @returns World position in metres.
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
   * Ask one reference for metric geometry, and get back what it can honestly
   * give.
   *
   * This gated promotion path refuses by default. A candidate promotes only
   * with a settled frame scale, an `observed` producing analysis, no competing
   * reading or open issue, confidence at the caller's floor and geometric
   * primitives. Other candidates land in `withheld` with the first failing
   * reason; non-observed analyses land in `skipped` with their `unsupported` or
   * `not-run` status. The lower-level point mapper remains separately
   * callable.
   *
   * The result is therefore never a design. It is a proposal the authored
   * building source may accept, reject, or contradict; the source of truth
   * stays the TypeScript that a human and a coding agent wrote.
   *
   * Gates run in a fixed order and the first failing one names the withholding:
   * `unobserved`, `ambiguous-candidate`, `open-issue`, `low-confidence`,
   * `unsupported-geometry` (only line, polyline and region carry an outline),
   * then `unknown-scale`. A promoted candidate carries one world-metre outline
   * per primitive it reads, in the candidate's primitive order. Candidates,
   * withholdings and skips keep the reference's declaration order. An invalid
   * reference, refused by {@link validateDesignReference}, or a floor outside
   * [0, 1] throws an `Error` naming the first defect.
   *
   * @param props.reference Observed reference whose candidates are judged.
   * @param props.minimumConfidence Inclusive confidence floor, default `1`.
   * @returns The promoted, withheld and skipped readings.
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
   * The design variant one id names, or a thrown `Error` naming both the
   * lineage and the missing id.
   *
   * The first variant declared under the id is returned; duplicate ids are a
   * contradiction `validateDesignLineage` refuses, not one this lookup
   * re-decides.
   *
   * @param lineage Lineage holding the variant.
   * @param variant Id of the variant to resolve.
   * @returns The lineage's own variant record, not a copy.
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

  /**
   * Refuse a design lineage that `validateDesignLineage` rejects.
   *
   * Every lineage query reads ids, edges and phases on the premise that they
   * resolve, so each one calls this first and then answers only for a valid
   * record. The thrown `Error` names the lineage, the path of the first
   * violation, and what that path expected; a valid lineage returns nothing.
   *
   * @param lineage Lineage record to check.
   */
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
