import assert from "node:assert/strict";
import { nclose, throwsError, vclose } from "@automovie/config";
import type { IAutoMovieDesignComparison, IAutoMovieDesignDifference, IAutoMovieDesignImpact, IAutoMovieDesignLineage, IAutoMovieDesignPhaseSnapshot, IAutoMovieDesignPhaseState, IAutoMovieDesignPromotedReading, IAutoMovieDesignPromotion, IAutoMovieDesignReference, IAutoMovieDesignSkippedAnalysis, IAutoMovieDesignSourceFrame, IAutoMovieDesignSubject, IAutoMovieDesignWithholding, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";
import { namedFacts } from "../internal/test/archetypes/namedFacts";
import { brokenLineage } from "../internal/test/architecture/brokenLineage";
import { emptyLineage } from "../internal/test/architecture/emptyLineage";
import { lineageDigest } from "../internal/test/engine/lineageDigest";
import { renovationLineage } from "../internal/test/engine/renovationLineage";
import { sameProductData } from "../internal/test/engine/sameProductData";
import { AutoMovieEngineArchitecture } from "./AutoMovieEngineArchitecture";
import { AutoMovieEngineDesignLineage } from "./AutoMovieEngineDesignLineage";

describe("AutoMovieEngineDesignLineage alternatives", (): void => {
  /**
   * Compare shared-revision alternatives and pairwise decisions while retaining rejected schemes after selection.
   *
   * Scenarios:
   * 1. Two schemes on one revision differ in material, pattern, lighting, and layout, and every difference names a subject id both schemes carry. Two aspects of one subject stay two differences about one identity, never two subjects.
   * 2. An aspect only one scheme edits reports the other side as null, in both directions, so a one-sided change is a difference rather than a silence.
   * 3. An aspect both schemes edit to the same value is not a difference, while the subject still leaves the common basis: agreeing is not the same as not deciding.
   * 4. The common basis is exactly the subjects neither scheme edits.
   * 5. The two-option decision returns its one comparison in ascending option-id order with the expected reversed sides.
   * 6. Recording selection validates, preserves the tested difference list and changes the digest for this authored record pair.
   * 7. Two alternatives on different base revisions are refused rather than compared, and an unknown variant or decision is refused rather than answered as empty.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Calls designLineageCompare, decision comparisons, validation and digest, observing revision/side ids, complete authored difference/common lists, one decision pair, preserved selected-state differences and refusal fragments. Collapsing two floor aspects, reporting identical plaster as different or discarding a rejected option changes these records; no material or lighting is rendered.
   * @evidence contracts/development/testing.md#independent-expectations The renovation fixture explicitly changes floor material/pattern, lighting, one-sided layout/window and identical plaster, so differences and untouched common identities are hand-listed; digest assertions compare changed records without a stored hash oracle.
   * @evidence contracts/development/common.md#meaningful-documentation Two alternatives expose changed aspects, one-sided edits, equal edits and the untouched common basis. Decision ordering and selection have separate checks, and incompatible revisions and unknown IDs refuse.
   */
  test("compare shared-revision alternatives and pairwise decisions while retaining rejected schemes after selection", (): void => {
    const lineage: IAutoMovieDesignLineage = renovationLineage();
    const comparison: IAutoMovieDesignComparison = AutoMovieEngineDesignLineage.designLineageCompare(
      lineage,
      "warm-oak",
      "cool-stone",
    );

    assert.deepEqual([comparison.revision, comparison.left, comparison.right], ["r2", "warm-oak", "cool-stone"], "two interior schemes are compared on the revision they share");
    assert.deepEqual(comparison.differences, [
        {
          subject: "floor-oak",
          aspect: "material",
          left: "oak-rift-sawn",
          right: "limestone-honed",
        },
        {
          subject: "floor-oak",
          aspect: "pattern",
          left: "herringbone",
          right: "stack-bond",
        },
        {
          subject: "pendant-lamp",
          aspect: "lighting",
          left: "2700K",
          right: "4000K",
        },
        { subject: "room-main", aspect: "layout", left: "open", right: null },
        {
          subject: "window-north",
          aspect: "material",
          left: null,
          right: "bronze-frame",
        },
      ], "material, lighting, and layout differences all name a shared identity");
    assert.deepEqual(comparison.differences.some(
        (difference: IAutoMovieDesignDifference): boolean =>
          difference.subject === "wall-north",
      ), false, "the aspect both schemes settle identically is not reported as a difference");
    assert.deepEqual(comparison.common, [
        "door-leaf",
        "oak-texture",
        "opening-door",
        "shoring-frame",
        "wall-south",
        "wall-west",
      ], "the common basis is exactly the subjects neither scheme edits");

    const pairs: IAutoMovieDesignComparison[] = AutoMovieEngineDesignLineage.designLineageDecisionComparisons(
      lineage,
      "d-interior",
    );
    assert.deepEqual(pairs.map((pair: IAutoMovieDesignComparison): string[] => [
        pair.left,
        pair.right,
      ]), [["cool-stone", "warm-oak"]], "the open decision compares its two options in ascending option order");
    assert.deepEqual(pairs[0]!.differences, [
        {
          subject: "floor-oak",
          aspect: "material",
          left: "limestone-honed",
          right: "oak-rift-sawn",
        },
        {
          subject: "floor-oak",
          aspect: "pattern",
          left: "stack-bond",
          right: "herringbone",
        },
        {
          subject: "pendant-lamp",
          aspect: "lighting",
          left: "4000K",
          right: "2700K",
        },
        { subject: "room-main", aspect: "layout", left: null, right: "open" },
        {
          subject: "window-north",
          aspect: "material",
          left: "bronze-frame",
          right: null,
        },
      ], "the pairwise comparison is the mirror of the direct one");

    const settled: IAutoMovieDesignLineage = brokenLineage(
      (draft: IAutoMovieDesignLineage): void => {
        draft.decisions[0]!.selected = "warm-oak";
      },
    );
    assert.deepEqual(AutoMovieEngineArchitecture.validateDesignLineage({ lineage: settled }).success, true, "a settled decision still validates");
    assert.deepEqual(AutoMovieEngineDesignLineage.designLineageCompare(settled, "warm-oak", "cool-stone").differences, comparison.differences, "the rejected scheme is still comparable after the choice is made");
    assert.ok(AutoMovieEngineDesignLineage.designLineageDigest(settled) !== AutoMovieEngineDesignLineage.designLineageDigest(lineage), "recording the selection moves the lineage digest");

    assert.ok(throwsError(
        (): IAutoMovieDesignComparison =>
          AutoMovieEngineDesignLineage.designLineageCompare(
            lineage,
            "warm-oak",
            "legacy-scheme",
          ),
        [
          'cannot compare variant "warm-oak" of revision "r2"',
          'variant "legacy-scheme" of revision "r1"',
        ],
      ), "alternatives on different base revisions are refused, not mixed");
    assert.ok(throwsError(
        (): IAutoMovieDesignComparison =>
          AutoMovieEngineDesignLineage.designLineageCompare(
            lineage,
            "warm-oak",
            "brutalist",
          ),
        'has no design variant "brutalist"',
      ), "an unknown alternative is refused rather than compared as empty");
    assert.ok(throwsError(
        (): IAutoMovieDesignComparison[] =>
          AutoMovieEngineDesignLineage.designLineageDecisionComparisons(
            lineage,
            "d-roof",
          ),
        'has no decision "d-roof"',
      ), "an unknown decision is refused rather than answered with no pairs");
  });
});

describe("AutoMovieEngineDesignLineage.designLineageImpact", (): void => {
  /**
   * Trace changed identities through authored derivation edges and account for unaffected artifacts beside invalidated ones.
   *
   * Scenarios:
   * 1. One opening change invalidates the wall mesh, the finish cut, the door mesh, the quantity, and the render, and leaves the six unrelated artifacts untouched.
   * 2. The same question asked twice about the same identity deduplicates rather than doubling the answer.
   * 3. Naming oak-texture as changed reaches its declared dependents, including render-warm while leaving render-cool unaffected; no asset bytes are replaced.
   * 4. A derived artifact named as changed invalidates itself and its dependents.
   * 5. Two unrelated changes union their impact rather than one shadowing the other.
   * 6. Changing nothing invalidates nothing and leaves every artifact accounted for, which is the boundary that proves the partition is total.
   * 7. An identity no graph declared is refused rather than traced as empty, and an incoherent lineage is refused before any impact is computed.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Calls designLineageImpact for subject, asset and derived-artifact ids, comparing complete changed/invalidated/unaffected lists and named refusals. A missing transitive dependency, a changed artifact excluded from itself, duplicate ids or collateral invalidation of unrelated artifacts changes these observations; the call computes a graph answer without rebuilding outputs.
   * @evidence contracts/development/testing.md#independent-expectations Explicit fixture input edges give opening-door's five invalidated and six unaffected artifacts, and oak-texture's four invalidated and seven unaffected artifacts. Literal partitions also cover the changed mesh, union of unrelated ids and empty set. The duplicate-id relation shares the same query, beside these independent lists; neither that relation nor the asset id observes changed disk bytes.
   * @evidence contracts/development/common.md#meaningful-documentation Opening, texture and derived-artifact changes follow declared dependencies. Duplicate, combined and empty requests exercise the impact partition, while unknown IDs and incoherent input refuse.
   */
  test("trace changed identities through authored derivation edges and account for unaffected artifacts beside invalidated ones", (): void => {
    const lineage: IAutoMovieDesignLineage = renovationLineage();

    assert.deepEqual(AutoMovieEngineDesignLineage.designLineageImpact(lineage, ["opening-door"]), {
        changed: ["opening-door"],
        invalidated: [
          "cut-floor-oak",
          "mesh-door-leaf",
          "mesh-wall-north",
          "quantity-finishes",
          "render-lobby",
        ],
        unaffected: [
          "cut-floor-west",
          "mesh-wall-west",
          "render-cool",
          "render-strip-phase",
          "render-warm",
          "render-west",
        ],
      }, "one opening change invalidates its wall, cut, door, quantity, and render");

    assert.deepEqual(AutoMovieEngineDesignLineage.designLineageImpact(lineage, [
        "opening-door",
        "opening-door",
      ]), AutoMovieEngineDesignLineage.designLineageImpact(lineage, ["opening-door"]), "asking twice about one identity deduplicates instead of doubling");

    assert.deepEqual(AutoMovieEngineDesignLineage.designLineageImpact(lineage, ["oak-texture"]), {
        changed: ["oak-texture"],
        invalidated: [
          "cut-floor-oak",
          "quantity-finishes",
          "render-lobby",
          "render-warm",
        ],
        unaffected: [
          "cut-floor-west",
          "mesh-door-leaf",
          "mesh-wall-north",
          "mesh-wall-west",
          "render-cool",
          "render-strip-phase",
          "render-west",
        ],
      }, "changing an imported asset's bytes invalidates the outputs reading it");

    assert.deepEqual(AutoMovieEngineDesignLineage.designLineageImpact(lineage, [
        "mesh-wall-north",
      ]), {
        changed: ["mesh-wall-north"],
        invalidated: [
          "cut-floor-oak",
          "mesh-wall-north",
          "quantity-finishes",
          "render-lobby",
        ],
        unaffected: [
          "cut-floor-west",
          "mesh-door-leaf",
          "mesh-wall-west",
          "render-cool",
          "render-strip-phase",
          "render-warm",
          "render-west",
        ],
      }, "a derived artifact named as changed invalidates itself and its dependents");

    assert.deepEqual(AutoMovieEngineDesignLineage.designLineageImpact(lineage, [
        "opening-door",
        "wall-west",
      ]), {
        changed: ["opening-door", "wall-west"],
        invalidated: [
          "cut-floor-oak",
          "cut-floor-west",
          "mesh-door-leaf",
          "mesh-wall-north",
          "mesh-wall-west",
          "quantity-finishes",
          "render-lobby",
          "render-west",
        ],
        unaffected: ["render-cool", "render-strip-phase", "render-warm"],
      }, "two unrelated changes union their impact");

    assert.deepEqual(AutoMovieEngineDesignLineage.designLineageImpact(lineage, []), {
        changed: [],
        invalidated: [],
        unaffected: [
          "cut-floor-oak",
          "cut-floor-west",
          "mesh-door-leaf",
          "mesh-wall-north",
          "mesh-wall-west",
          "quantity-finishes",
          "render-cool",
          "render-lobby",
          "render-strip-phase",
          "render-warm",
          "render-west",
        ],
      }, "changing nothing invalidates nothing and accounts for every artifact");

    assert.ok(throwsError(
        (): IAutoMovieDesignImpact =>
          AutoMovieEngineDesignLineage.designLineageImpact(lineage, ["wall-east"]),
        'has no identity "wall-east" to trace',
      ), "an identity no graph declared is refused rather than traced as empty");
    assert.ok(throwsError(
        (): IAutoMovieDesignImpact =>
          AutoMovieEngineDesignLineage.designLineageImpact(
            brokenLineage((draft: IAutoMovieDesignLineage): void => {
              draft.head = "r9";
            }),
            ["opening-door"],
          ),
        'head revision "r9" does not resolve',
      ), "an incoherent lineage is refused before any impact is computed");
  });
});

describe("AutoMovieEngineDesignLineage digests", (): void => {
  /**
   * Digest complete lineage content and selected views independently of authored
   * array order.
   *
   * Scenarios:
   *
   * 1. The same fixture digests identically twice; reversing the listed top-level
   *    arrays, variant changes, phase prerequisites and artifact inputs preserves
   *    its digest.
   * 2. Editing one authored value moves the digest.
   * 3. A view digest replays: the same alternative at the same phase twice is one
   *    value.
   * 4. Two alternatives of one revision digest differently, and the base design
   *    differs from both.
   * 5. The same alternative at two phases digests differently.
   * 6. Replacing the declared texture digest and all its citation digests changes
   *    the tested view without reading a texture file.
   * 7. Two designs whose subject/aspect text concatenates to the same characters
   *    without field boundaries digest differently.
   * 8. An unknown alternative or phase is refused rather than digested.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Calls whole-lineage and selected-view digest functions, observing replay equality, the listed reversals, distinct authored value/base/variant/phase/asset-digest pairs, one field-boundary pair and unknown-selector throws. Order-dependent serialization or omitted selected facts contradict these relations; no stored expected hash or renderer output is compared.
   * @evidence contracts/development/testing.md#independent-expectations Repeated and reshuffled records must serialize equivalently; explicit authored value/variant/phase/asset changes and an ab+c versus a+bc field-boundary pair supply relations without a stored digest transcript, which tests serialization distinctions rather than universal hash uniqueness.
   * @evidence contracts/development/common.md#meaningful-documentation Reordered records and repeated views preserve their digests. Authored values, variants, phases, asset citations and different text field boundaries change the tested digests.
   */
  test("digest complete lineage content and selected views independently of authored array order", (): void => {
    const lineage: IAutoMovieDesignLineage = renovationLineage();
    assert.deepEqual(AutoMovieEngineDesignLineage.designLineageDigest(lineage), AutoMovieEngineDesignLineage.designLineageDigest(renovationLineage()), "the same authored lineage digests to the same value twice");

    const shuffled: IAutoMovieDesignLineage = brokenLineage(
      (draft: IAutoMovieDesignLineage): void => {
        draft.subjects.reverse();
        draft.revisions.reverse();
        draft.phases.reverse();
        draft.lifecycles.reverse();
        draft.variants.reverse();
        draft.decisions.reverse();
        draft.derived.reverse();
        for (const variant of draft.variants) variant.changes.reverse();
        for (const phase of draft.phases) phase.requires.reverse();
        for (const artifact of draft.derived) artifact.inputs.reverse();
      },
    );
    assert.deepEqual(AutoMovieEngineDesignLineage.designLineageDigest(shuffled), AutoMovieEngineDesignLineage.designLineageDigest(lineage), "reshuffling every authored array leaves the digest unchanged");
    assert.ok(AutoMovieEngineDesignLineage.designLineageDigest(
        brokenLineage((draft: IAutoMovieDesignLineage): void => {
          draft.variants[0]!.changes[0]!.value = "oak-plain-sawn";
        }),
      ) !== AutoMovieEngineDesignLineage.designLineageDigest(lineage), "editing one authored value moves the digest");

    const warm: string = AutoMovieEngineDesignLineage.designLineageViewDigest(
      lineage,
      {
        variant: "warm-oak",
        phase: "finishes",
      },
    );
    assert.deepEqual(AutoMovieEngineDesignLineage.designLineageViewDigest(renovationLineage(), {
        variant: "warm-oak",
        phase: "finishes",
      }), warm, "replaying one alternative at one phase yields the same view digest");
    const cool: string = AutoMovieEngineDesignLineage.designLineageViewDigest(
      lineage,
      {
        variant: "cool-stone",
        phase: "finishes",
      },
    );
    const base: string = AutoMovieEngineDesignLineage.designLineageViewDigest(
      lineage,
      {
        variant: null,
        phase: "finishes",
      },
    );
    assert.ok(((): boolean => {
        const observed: number = new Set([warm, cool, base]).size;
        return typeof observed === "number" && nclose(observed, 3);
      })(), "the two alternatives and the base design are three distinct views");
    assert.ok(AutoMovieEngineDesignLineage.designLineageViewDigest(lineage, {
        variant: "warm-oak",
        phase: "structure",
      }) !== warm, "the same alternative at an earlier phase is a different view");

    assert.ok(AutoMovieEngineDesignLineage.designLineageViewDigest(
        brokenLineage((draft: IAutoMovieDesignLineage): void => {
          // Update the declared asset digest and all matching citation metadata
          // together. This test does not replace a file or rebake an output;
          // changing only the subject would leave its old quotes inconsistent.
          const replaced: string = lineageDigest("5d");
          draft.subjects.find(
            (subject: IAutoMovieDesignSubject): boolean =>
              subject.id === "oak-texture",
          )!.digest = replaced;
          for (const artifact of draft.derived)
            for (const citation of artifact.assets)
              if (citation.subject === "oak-texture") citation.digest = replaced;
        }),
        { variant: "warm-oak", phase: "finishes" },
      ) !== warm, "an imported texture's bytes move the view although the design did not");

    // Concatenation without field boundaries would read these subject/aspect
    // pairs identically: `ab` + `c` against `a` + `bc`.
    function collidable(
      subject: string,
      aspect: string,
    ): IAutoMovieDesignLineage {
      return {
        version: 1,
        id: "collide",
        head: "r1",
        subjects: [{ id: subject, graph: "element", digest: null }],
        revisions: [{ id: "r1", parent: null, digest: lineageDigest("0f") }],
        phases: [],
        lifecycles: [{ subject, introducedIn: null, removedIn: null }],
        variants: [
          {
            id: "v1",
            label: "one",
            base: "r1",
            changes: [
              {
                id: "c1",
                subject,
                aspect,
                value: "v",
                rationale: "collision probe",
              },
            ],
          },
        ],
        decisions: [],
        derived: [],
      };
    }
    assert.ok(AutoMovieEngineDesignLineage.designLineageViewDigest(
        collidable("ab", "c"),
        {
          variant: "v1",
          phase: null,
        },
      ) !==
        AutoMovieEngineDesignLineage.designLineageViewDigest(
          collidable("a", "bc"),
          {
            variant: "v1",
            phase: null,
          },
        ), "authored text cannot forge a field boundary in the digest");

    assert.ok(throwsError(
        (): string =>
          AutoMovieEngineDesignLineage.designLineageViewDigest(lineage, {
            variant: "brutalist",
            phase: null,
          }),
        'has no design variant "brutalist"',
      ), "an unknown alternative is refused rather than digested");
    assert.ok(throwsError(
        (): string =>
          AutoMovieEngineDesignLineage.designLineageViewDigest(lineage, {
            variant: "warm-oak",
            phase: "topping-out",
          }),
        'has no construction phase "topping-out"',
      ), "an unknown phase is refused rather than digested");
  });
});

describe("AutoMovieEngineDesignLineage phase states", (): void => {
  /**
   * Query phase prerequisites, lifecycle roles/presence and identity projection
   * at demolition, shoring and completion.
   *
   * Scenarios:
   *
   * 1. The out-of-order fixture returns the expected prerequisite order with
   *    ascending-id ties; this unit does not perform a second array permutation.
   * 2. At `strip` the demolished wall is gone, the retained fabric stands, and
   *    everything the work has yet to install reads `pending`.
   * 3. At `shore` the same demolished wall is still standing, which separates the
   *    work-level role from the per-phase presence.
   * 4. At `shore` the temporary shoring is `present`; at `structure` it is `removed`
   *    while keeping the role `temporary`, and the sibling `strip` leaves it
   *    `pending` because neither branch precedes the other.
   * 5. A null phase answers for the completed work: everything ever removed is gone
   *    and everything else stands.
   * 6. Four differently shaped consumer collections project to exactly the same ids
   *    at one phase and to a different same set at another, and an id the lineage
   *    never declared survives both.
   * 7. A lineage with no phases still orders and still answers for the completed
   *    work.
   * 8. A phase the plan does not contain is refused rather than answered.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Calls phase order/snapshot and generic designLineageProject, comparing the whole strip snapshot, selected shore/structure states, completed state strings and projected ids of four local row shapes. Confusing whole-lifecycle role with current presence, linearizing incomparable branches or dropping untracked stage-camera changes these observations; these rows do not invoke compiled scene, drawing, quantity or render hosts.
   * @evidence contracts/development/testing.md#independent-expectations The authored diamond with shore and strip as incomparable siblings determines every subject's role and presence; four existing row shapes carry the same explicit ids, so expected projection is hand-listed rather than produced by another snapshot query.
   * @evidence contracts/development/common.md#meaningful-documentation Prerequisites and ID ties order phases. Retained, demolished, new and temporary subjects change state by phase, and four projections, completed work and a no-phase lineage exercise the resulting sets.
   */
  test("query phase prerequisites, lifecycle roles/presence and identity projection at demolition, shoring and completion", (): void => {
    const lineage: IAutoMovieDesignLineage = renovationLineage();
    assert.deepEqual(AutoMovieEngineArchitecture.validateDesignLineage({ lineage }).success, true, "the authored renovation lineage is self-consistent");

    assert.deepEqual(AutoMovieEngineDesignLineage.designLineagePhaseOrder(lineage), ["survey", "shore", "strip", "structure", "services", "finishes"], "the construction plan orders by prerequisite then by ascending id");

    assert.deepEqual(AutoMovieEngineDesignLineage.designLineagePhaseSnapshot(lineage, "strip"), {
        phase: "strip",
        states: [
          {
            subject: "door-leaf",
            graph: "element",
            role: "new",
            presence: "pending",
          },
          {
            subject: "floor-oak",
            graph: "material-layer",
            role: "new",
            presence: "pending",
          },
          {
            subject: "oak-texture",
            graph: "asset",
            role: "retained",
            presence: "present",
          },
          {
            subject: "opening-door",
            graph: "opening",
            role: "new",
            presence: "pending",
          },
          {
            subject: "pendant-lamp",
            graph: "fixture",
            role: "new",
            presence: "pending",
          },
          {
            subject: "room-main",
            graph: "space",
            role: "retained",
            presence: "present",
          },
          {
            subject: "shoring-frame",
            graph: "element",
            role: "temporary",
            presence: "pending",
          },
          {
            subject: "wall-north",
            graph: "element",
            role: "retained",
            presence: "present",
          },
          {
            subject: "wall-south",
            graph: "element",
            role: "demolished",
            presence: "removed",
          },
          {
            subject: "wall-west",
            graph: "element",
            role: "retained",
            presence: "present",
          },
          {
            subject: "window-north",
            graph: "opening",
            role: "new",
            presence: "pending",
          },
        ],
      }, "the demolition phase reports every subject's role and presence");

    const shoring: IAutoMovieDesignPhaseState[] =
      AutoMovieEngineDesignLineage.designLineagePhaseSnapshot(
        lineage,
        "shore",
      ).states;
    assert.deepEqual(shoring.find(
        (state: IAutoMovieDesignPhaseState): boolean =>
          state.subject === "wall-south",
      ), {
        subject: "wall-south",
        graph: "element",
        role: "demolished",
        presence: "present",
      }, "a wall marked for demolition is still standing before its phase");
    assert.deepEqual(shoring.find(
        (state: IAutoMovieDesignPhaseState): boolean =>
          state.subject === "shoring-frame",
      ), {
        subject: "shoring-frame",
        graph: "element",
        role: "temporary",
        presence: "present",
      }, "the temporary shoring is up in its own phase");
    assert.deepEqual(AutoMovieEngineDesignLineage.designLineagePhaseSnapshot(
        lineage,
        "structure",
      ).states.find(
        (state: IAutoMovieDesignPhaseState): boolean =>
          state.subject === "shoring-frame",
      ), {
        subject: "shoring-frame",
        graph: "element",
        role: "temporary",
        presence: "removed",
      }, "the shoring is taken out again once the structure phase completes");

    assert.deepEqual(AutoMovieEngineDesignLineage.designLineagePhaseSnapshot(
        lineage,
        null,
      ).states.map(
        (state: IAutoMovieDesignPhaseState): string =>
          `${state.subject}:${state.role}:${state.presence}`,
      ), [
        "door-leaf:new:present",
        "floor-oak:new:present",
        "oak-texture:retained:present",
        "opening-door:new:present",
        "pendant-lamp:new:present",
        "room-main:retained:present",
        "shoring-frame:temporary:removed",
        "wall-north:retained:present",
        "wall-south:demolished:removed",
        "wall-west:retained:present",
        "window-north:new:present",
      ], "the completed work keeps everything the plan never removes");

    // Four consumers of four different shapes, carrying the same identities plus
    // one the lineage never declared.
    const ids: string[] = [
      "wall-north",
      "wall-south",
      "shoring-frame",
      "stage-camera",
    ];
    const sceneNodes: { id: string; model: string }[] = ids.map(
      (id: string): { id: string; model: string } => ({
        id,
        model: `${id}-model`,
      }),
    );
    const drawingRows: { id: string; sheet: string }[] = ids.map(
      (id: string): { id: string; sheet: string } => ({ id, sheet: "A-101" }),
    );
    const quantityLines: { id: string; unit: string; amount: number }[] = ids.map(
      (id: string): { id: string; unit: string; amount: number } => ({
        id,
        unit: "m2",
        amount: 1,
      }),
    );
    const renderDraws: { id: string; pass: string }[] = ids.map(
      (id: string): { id: string; pass: string } => ({ id, pass: "beauty" }),
    );
    function projected(phase: string | null): string[][] {
      return [
        AutoMovieEngineDesignLineage.designLineageProject(
          lineage,
          phase,
          sceneNodes,
        ).map((row: { id: string; model: string }): string => row.id),
        AutoMovieEngineDesignLineage.designLineageProject(
          lineage,
          phase,
          drawingRows,
        ).map((row: { id: string; sheet: string }): string => row.id),
        AutoMovieEngineDesignLineage.designLineageProject(
          lineage,
          phase,
          quantityLines,
        ).map(
          (row: { id: string; unit: string; amount: number }): string => row.id,
        ),
        AutoMovieEngineDesignLineage.designLineageProject(
          lineage,
          phase,
          renderDraws,
        ).map((row: { id: string; pass: string }): string => row.id),
      ];
    }
    assert.deepEqual(projected("strip"), [
        ["wall-north", "stage-camera"],
        ["wall-north", "stage-camera"],
        ["wall-north", "stage-camera"],
        ["wall-north", "stage-camera"],
      ], "scene, drawing, quantity, and render agree on what stands at demolition");
    assert.deepEqual(projected("shore"), [
        ["wall-north", "wall-south", "shoring-frame", "stage-camera"],
        ["wall-north", "wall-south", "shoring-frame", "stage-camera"],
        ["wall-north", "wall-south", "shoring-frame", "stage-camera"],
        ["wall-north", "wall-south", "shoring-frame", "stage-camera"],
      ], "the same four consumers agree on the different set standing at shoring");

    const bare: IAutoMovieDesignLineage = emptyLineage();
    assert.deepEqual([
        AutoMovieEngineDesignLineage.designLineagePhaseOrder(bare),
        AutoMovieEngineDesignLineage.designLineagePhaseSnapshot(bare, null)
          .states,
        AutoMovieEngineDesignLineage.designLineageProject(
          bare,
          null,
          sceneNodes,
        ).map((row: { id: string; model: string }): string => row.id),
      ], [[], [], ids], "a lineage with no construction sequence still orders and still answers");

    assert.ok(throwsError(
        (): IAutoMovieDesignPhaseSnapshot =>
          AutoMovieEngineDesignLineage.designLineagePhaseSnapshot(
            lineage,
            "topping-out",
          ),
        'has no construction phase "topping-out"',
      ), "a phase the plan does not contain is refused, not answered");
  });
});

describe("AutoMovieEngineDesignLineage.promoteDesignObservations", (): void => {
  const PLAN_DIGEST: string =
    "sha256:1111111111111111111111111111111111111111111111111111111111111111" as string;

  /**
   * The authored raster frame maps one source coordinate unit to 0.01 world
   * metres.
   */
  function planFrame(): IAutoMovieDesignSourceFrame {
    return {
      id: "plan-1",
      page: 1,
      view: "plan",
      level: "ground",
      bounds: { width: 1000, height: 800 },
      anchor: { x: 0, y: 0 },
      scaleCandidates: [
        {
          id: "plan-bar",
          metersPerUnit: 0.01,
          confidence: 0.95,
          basis: "scale-bar",
        },
      ],
      scale: "plan-bar",
      axisX: { x: 1, y: 0, z: 0 },
      axisY: { x: 0, y: 0, z: 1 },
      origin: { x: 0, y: 0, z: 0 },
      up: { x: 0, y: 1, z: 0 },
      north: { x: 0, y: 0, z: -1 },
      transform: null,
    };
  }

  /** The unsettled section: two plausible scales and no chosen one. */
  function sectionFrame(): IAutoMovieDesignSourceFrame {
    return {
      ...planFrame(),
      id: "section-1",
      view: "section",
      level: null,
      scaleCandidates: [
        {
          id: "fifty",
          metersPerUnit: 0.02,
          confidence: 0.4,
          basis: "assumed 1:50",
        },
        {
          id: "hundred",
          metersPerUnit: 0.04,
          confidence: 0.4,
          basis: "assumed 1:100",
        },
      ],
      scale: null,
      axisY: { x: 0, y: -1, z: 0 },
      north: null,
    };
  }

  /**
   * The same pavilion sheet, arranged so every promotion verdict is reachable:
   * one clean west run, two competing north centrelines, one occluded door, a
   * label that is text rather than geometry, a section line whose scale nobody
   * settled, a reading no analysis ever claimed, and two analyses that produced
   * nothing at all.
   */
  function observation(): IAutoMovieDesignReference {
    return {
      version: 1,
      id: "pavilion-plan",
      asset: "public/design-references/pavilion-plan.png",
      digest: PLAN_DIGEST,
      media: "image/png",
      frames: [planFrame(), sectionFrame()],
      primitives: [
        {
          id: "west-run",
          frame: "plan-1",
          type: "polyline",
          points: [
            { x: 100, y: 100 },
            { x: 100, y: 500 },
            { x: 300, y: 500 },
          ],
          text: null,
        },
        {
          id: "north-outer",
          frame: "plan-1",
          type: "line",
          points: [
            { x: 100, y: 100 },
            { x: 700, y: 100 },
          ],
          text: null,
        },
        {
          id: "north-inner",
          frame: "plan-1",
          type: "line",
          points: [
            { x: 100, y: 120 },
            { x: 700, y: 120 },
          ],
          text: null,
        },
        {
          id: "room-label",
          frame: "plan-1",
          type: "text",
          points: [{ x: 400, y: 300 }],
          text: "PAVILION",
        },
        {
          id: "section-wall",
          frame: "section-1",
          type: "line",
          points: [
            { x: 200, y: 600 },
            { x: 200, y: 200 },
          ],
          text: null,
        },
        {
          id: "stray-run",
          frame: "plan-1",
          type: "line",
          points: [
            { x: 20, y: 20 },
            { x: 40, y: 20 },
          ],
          text: null,
        },
      ],
      analyses: [
        {
          id: "wall-centerline",
          frame: "plan-1",
          subject: "wall-centerline",
          outcome: {
            success: true,
            candidates: ["wall-west", "wall-north-outer", "wall-north-inner"],
          },
        },
        {
          id: "label-read",
          frame: "plan-1",
          subject: "room-label",
          outcome: { success: true, candidates: ["room-name"] },
        },
        {
          id: "section-wall-read",
          frame: "section-1",
          subject: "wall-centerline",
          outcome: { success: true, candidates: ["section-wall-line"] },
        },
        {
          id: "opening-detection",
          frame: "plan-1",
          subject: "opening",
          outcome: {
            success: false,
            type: "unsupported",
            reason:
              "This host reads no door symbol library, so the swing arc is not resolved into an opening.",
          },
        },
        {
          id: "storey-datum",
          frame: "section-1",
          subject: "storey-datum",
          outcome: {
            success: false,
            type: "not-run",
            reason:
              "The section scale is unsettled, so no datum extraction was attempted.",
          },
        },
      ],
      candidates: [
        {
          id: "wall-west",
          semantic: "wall-centerline",
          primitives: ["west-run"],
          confidence: 1,
          alternatives: [],
          issues: [],
        },
        {
          id: "wall-north-outer",
          semantic: "wall-centerline",
          primitives: ["north-outer"],
          confidence: 0.6,
          alternatives: ["wall-north-inner"],
          issues: [],
        },
        {
          id: "wall-north-inner",
          semantic: "wall-centerline",
          primitives: ["north-inner"],
          confidence: 0.6,
          alternatives: ["wall-north-outer"],
          issues: ["door-occluded"],
        },
        {
          id: "room-name",
          semantic: "room-label",
          primitives: ["room-label"],
          confidence: 1,
          alternatives: [],
          issues: [],
        },
        {
          id: "section-wall-line",
          semantic: "wall-centerline",
          primitives: ["section-wall"],
          confidence: 1,
          alternatives: [],
          issues: [],
        },
        {
          id: "stray-reading",
          semantic: "wall-centerline",
          primitives: ["stray-run"],
          confidence: 1,
          alternatives: [],
          issues: [],
        },
      ],
      issues: [
        {
          id: "door-occluded",
          kind: "occluded",
          subjects: ["wall-north-inner"],
          detail:
            "The planter hatch covers the door jamb, so the opening width cannot be read from this sheet.",
          open: true,
        },
      ],
    };
  }

  /** Every withholding as `candidate:reason`, so a verdict is pinned per reading. */
  function verdicts(
    mutate: (value: IAutoMovieDesignReference) => void,
    minimumConfidence?: number,
  ): { promoted: string[]; withheld: string[]; skipped: string[] } {
    const value: IAutoMovieDesignReference = observation();
    mutate(value);
    const promotion: IAutoMovieDesignPromotion =
      AutoMovieEngineDesignLineage.promoteDesignObservations(
        minimumConfidence === undefined
          ? { reference: value }
          : { reference: value, minimumConfidence },
      );
    return {
      promoted: promotion.promoted.map(
        (entry: IAutoMovieDesignPromotedReading): string => entry.candidate,
      ),
      withheld: promotion.withheld.map(
        (entry: IAutoMovieDesignWithholding): string =>
          `${entry.candidate}:${entry.reason}`,
      ),
      skipped: promotion.skipped.map(
        (entry: IAutoMovieDesignSkippedAnalysis): string =>
          `${entry.analysis}:${entry.status}`,
      ),
    };
  }

  /**
   * Promote eligible recorded observations into proposed metric outlines while
   * preserving withheld/skipped reasons and source data.
   *
   * Scenarios:
   *
   * 1. Out of six readings of one sheet, exactly one promotes: the rest are withheld
   *    as ambiguous, blocked, non-geometric, unscaled, or unclaimed, and the two
   *    barren analyses are reported as skipped rather than as silence.
   * 2. Two competing centrelines are both withheld, and neither is chosen by
   *    confidence, count, or order: ambiguity is not broken by the engine.
   * 3. Deleting the competition is not enough — a 0.6 reading still fails the
   *    default certainty floor, and clears it only when the caller lowers the bar
   *    on purpose.
   * 4. At the lowered 0.5 floor an open issue still blocks the 0.6-confidence inner
   *    reading; closing it releases that candidate beside the already eligible
   *    readings.
   * 5. A text label never becomes geometry, and an unsettled section scale is
   *    refused rather than resolved to either of its two candidates.
   * 6. A reading no analysis produced is withheld as unobserved, so a candidate
   *    cannot enter the design by simply existing.
   * 7. The same authored reference produces equal promotion data twice, and it still
   *    equals a fresh source fixture after the calls.
   * 8. The mapping from sheet to world is hand-checked, including the frame's
   *    optional placement transform, and refuses outright on an unsettled scale.
   * 9. A direct coordinate-query call with a degenerate axis maps without dividing
   *    by zero; this bypasses reference admission, which rejects that frame.
   * 10. An invalid reference and an out-of-range confidence floor both throw instead
   *     of returning a partial promotion.
   *
   * @evidence contracts/development/testing.md#behavioral-verification The ordered assertion part calls promoteDesignObservations, designReferenceWorldPoint and designFrameScale, inspecting promoted ids/outlines/semantic label, withholding reason codes, skipped analysis/status pairs, scale answers and refusal fragments. Releasing ambiguous/unclaimed/text readings or inventing a section scale changes these observations; independent detail-message wording and image recognition accuracy are not asserted.
   * @evidence contracts/development/testing.md#independent-expectations Authored 0.01 m/unit coordinates map to (1,0,1),(1,0,5),(3,0,5), and scale 2 plus a Y quarter-turn and translation (10,1,-2) maps (500,400) to (18,1,-12) under original vclose limits. Literal gate outcomes distinguish default floor 1, lowered 0.5 and zero; plain-data replay/nonmutation use sameProductData at numeric tolerance zero and share the same product function, beside those independent coordinates and verdicts.
   * @evidence contracts/development/common.md#meaningful-documentation Candidate certainty, competition, blocking issues and provenance distinguish promoted from withheld readings. A hand-mapped frame checks sheet coordinates, and invalid reference or threshold inputs throw.
   */
  test("promote eligible recorded observations into proposed metric outlines while preserving withheld/skipped reasons and source data", (): void => {
    {
        const base: { promoted: string[]; withheld: string[]; skipped: string[] } =
          verdicts((): void => {});
        assert.deepEqual(base, {
            promoted: ["wall-west"],
            withheld: [
              "wall-north-outer:ambiguous-candidate",
              "wall-north-inner:ambiguous-candidate",
              "room-name:unsupported-geometry",
              "section-wall-line:unknown-scale",
              "stray-reading:unobserved",
            ],
            skipped: ["opening-detection:unsupported", "storey-datum:not-run"],
          }, "one clean run promotes and every other reading is withheld with its reason");
        assert.deepEqual(verdicts((): void => {}, 0.5).withheld.slice(0, 2), [
            "wall-north-outer:ambiguous-candidate",
            "wall-north-inner:ambiguous-candidate",
          ], "the two competing centrelines are still both withheld at a floor they both clear");
        function unopposed(value: IAutoMovieDesignReference): void {
          value.candidates[1]!.alternatives = [];
          value.candidates[2]!.alternatives = [];
        }
        assert.deepEqual(verdicts(unopposed).withheld.slice(0, 2), ["wall-north-outer:low-confidence", "wall-north-inner:open-issue"], "an unopposed 0.6 reading still fails the default certainty floor");
        assert.deepEqual(verdicts(unopposed, 0.5), {
            promoted: ["wall-west", "wall-north-outer"],
            withheld: [
              "wall-north-inner:open-issue",
              "room-name:unsupported-geometry",
              "section-wall-line:unknown-scale",
              "stray-reading:unobserved",
            ],
            skipped: ["opening-detection:unsupported", "storey-datum:not-run"],
          }, "lowering the floor on purpose releases the unopposed, unblocked reading only");
        assert.deepEqual(verdicts((value: IAutoMovieDesignReference): void => {
            unopposed(value);
            value.issues[0]!.open = false;
          }, 0.5).promoted, ["wall-west", "wall-north-outer", "wall-north-inner"], "closing the occlusion issue releases exactly the candidate it blocked");
        assert.deepEqual(verdicts(
            (value: IAutoMovieDesignReference): string =>
              (value.frames[1]!.scale = "fifty"),
          ).promoted, ["wall-west", "section-wall-line"], "settling the section scale releases the section line and nothing else");
        assert.deepEqual(verdicts((value: IAutoMovieDesignReference): number | undefined =>
            value.analyses[0]!.outcome.success
              ? value.analyses[0]!.outcome.candidates.push("stray-reading")
              : undefined,
          ).promoted, ["wall-west", "stray-reading"], "claiming the stray reading turns it from unobserved into a promotion");
        // 7. Determinism and non-mutation.
        const source: IAutoMovieDesignReference = observation();
        const first: IAutoMovieDesignPromotion =
          AutoMovieEngineDesignLineage.promoteDesignObservations({
            reference: source,
          });
        const second: IAutoMovieDesignPromotion =
          AutoMovieEngineDesignLineage.promoteDesignObservations({
            reference: source,
          });
        assert.ok(sameProductData(first, second), "the same reference promotes to the same metres twice");
        assert.ok(sameProductData(source, observation()), "promotion leaves the observation exactly as it was read");
        assert.deepEqual(namedFacts([
            [
              "vertexCount",
              (): boolean => first.promoted[0]!.outlines[0]!.length === 3,
            ],
            [
              "start",
              (): boolean =>
                vclose(first.promoted[0]!.outlines[0]![0]!, { x: 1, y: 0, z: 1 }),
            ],
            [
              "corner",
              (): boolean =>
                vclose(first.promoted[0]!.outlines[0]![1]!, { x: 1, y: 0, z: 5 }),
            ],
            [
              "end",
              (): boolean =>
                vclose(first.promoted[0]!.outlines[0]![2]!, { x: 3, y: 0, z: 5 }),
            ],
          ]), { vertexCount: true, start: true, corner: true, end: true }, "the promoted west run is the hand-computed metric polyline");
        assert.deepEqual(first.promoted[0]!.semantic, "wall-centerline", "the promoted reading carries the candidate's own semantic label");
        // 8. The sheet-to-world mapping.
        assert.ok(vclose(
            AutoMovieEngineDesignLineage.designReferenceWorldPoint(planFrame(), {
              x: -50,
              y: -100,
            }),
            {
              x: -0.5,
              y: 0,
              z: -1,
            },
          ), "a point left and above the anchor maps to negative metres");
        assert.ok(vclose(
            AutoMovieEngineDesignLineage.designReferenceWorldPoint(
              { ...planFrame(), axisX: { x: 3, y: 0, z: 0 } },
              { x: 200, y: 0 },
            ),
            { x: 2, y: 0, z: 0 },
          ), "an unnormalized axis states a direction rather than a magnitude");
        assert.ok(vclose(
            AutoMovieEngineDesignLineage.designReferenceWorldPoint(
              {
                ...planFrame(),
                transform: {
                  translation: { x: 10, y: 1, z: -2 },
                  rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
                  scale: { x: 2, y: 2, z: 2 },
                },
              },
              { x: 500, y: 400 },
            ),
            { x: 18, y: 1, z: -12 },
          ), "the frame placement transform scales, rotates, then translates the mapping");
        assert.ok(vclose(
            AutoMovieEngineDesignLineage.designReferenceWorldPoint(
              { ...planFrame(), axisX: { x: 0, y: 0, z: 0 } },
              { x: 500, y: 400 },
            ),
            { x: 0, y: 0, z: 4 },
          ), "a degenerate axis maps without dividing by zero");
        assert.ok(throwsError(
            (): IAutoMovieVector3 =>
              AutoMovieEngineDesignLineage.designReferenceWorldPoint(sectionFrame(), {
                x: 1,
                y: 1,
              }),
            ["section-1", "no settled scale"],
          ), "an unsettled scale refuses to produce a world position at all");
        assert.ok(((): boolean => {
            const observed: (number | null)[] = [
              AutoMovieEngineDesignLineage.designFrameScale(planFrame()),
              AutoMovieEngineDesignLineage.designFrameScale(sectionFrame()),
              AutoMovieEngineDesignLineage.designFrameScale({
                ...sectionFrame(),
                scale: "ghost",
              }),
            ];
            return (
              Array.isArray(observed) &&
              observed.length === 3 &&
              typeof observed[0]! === "number" &&
              nclose(observed[0]!, 0.01) &&
              observed[1] === null &&
              observed[2] === null
            );
          })(), "a settled frame reports its metres per unit and an unsettled one reports none");
        // 10. Refusals.
        assert.ok(throwsError((): void => {
            const value: IAutoMovieDesignReference = observation();
            value.candidates[0]!.primitives[0] = "ghost";
            AutoMovieEngineDesignLineage.promoteDesignObservations({
              reference: value,
            });
          }, ["pavilion-plan", "$input.candidates[0].primitives[0]"]), "an invalid reference throws instead of promoting part of it");
        [-0.1, 1.5].forEach((floor: number): void =>
          assert.ok(throwsError(
              (): IAutoMovieDesignPromotion =>
                AutoMovieEngineDesignLineage.promoteDesignObservations({
                  reference: observation(),
                  minimumConfidence: floor,
                }),
              ["confidence floor"],
            ), `a confidence floor of ${floor} is refused`),
        );
        assert.deepEqual(verdicts((value: IAutoMovieDesignReference): void => {
            unopposed(value);
            value.issues[0]!.open = false;
          }, 0).promoted, ["wall-west", "wall-north-outer", "wall-north-inner"], "a floor of zero promotes every unopposed, unblocked, scaled reading");
    }
  });
});
