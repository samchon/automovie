import type {
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelDeclaration,
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMoviePartPoseRequest,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
} from "@automovie/interface";

import { holdsChoice as holdsChoiceInternal } from "../internal/family/holdsChoice";
import { drawModel } from "../internal/model-draw/drawModel";
import { modelForms } from "../internal/model-form/modelForms";
import { assembleSceneModel } from "../internal/model-runtime/assembleSceneModel";
import { installModel } from "../internal/model-runtime/installModel";
import { modelFills } from "../internal/model-runtime/modelFills";
import { modelFreedoms } from "../internal/model-runtime/modelFreedoms";
import { modelReshape } from "../internal/model-runtime/modelReshape";
import { modelResult } from "../internal/model-runtime/modelResult";
import { restExtent as restExtentInternal } from "../internal/model-runtime/restExtent";
import { assemblePartModel } from "../internal/part-model/assemblePartModel";
import { boundRigFormChange as boundRigFormChangeInternal } from "../internal/part-model/boundRigFormChange";
import { drawPartForm } from "../internal/part-model/drawPartForm";
import { evaluateRigForm as evaluateRigFormInternal } from "../internal/part-model/evaluateRigForm";
import { findUnreadNames as findUnreadNamesInternal } from "../internal/part-model/findUnreadNames";
import { finishPartMass as finishMass } from "../internal/part-model/finishPartMass";
import { measureFormRowMass as measureFormRowMassInternal } from "../internal/part-model/measureFormRowMass";
import { evaluatePartExpression as evaluatePartExpressionInternal } from "../internal/part-model/evaluatePartExpression";
import { evaluatePartOpeningPassage as evaluatePartOpeningPassageInternal } from "../internal/part-model/evaluatePartOpeningPassage";
import { prepareOpeningBlockers as prepareBlockers } from "../internal/part-model/prepareOpeningBlockers";
import { preparePartOpeningPassage as preparePassage } from "../internal/part-model/preparePartOpeningPassage";
import { preparePartReader } from "../internal/part-model/preparePartReader";
import { prepareRigFormEvaluator as prepareRigFormEvaluatorInternal } from "../internal/part-model/prepareRigFormEvaluator";
import { realizePartAppearance as realizePartAppearanceInternal } from "../internal/part-model/realizePartAppearance";
import { resolvePartSpace as resolvePartSpaceInternal } from "../internal/part-model/resolvePartSpace";
import { scopePartAssembly as scopePartAssemblyInternal } from "../internal/part-model/scopePartAssembly";
import { scopePartResult as scopePartResultInternal } from "../internal/part-model/scopePartResult";
import type { IAutoMovieGeometryPartAppearanceOptions } from "./IAutoMovieGeometryPartAppearanceOptions";
import type { IAutoMovieGeometryPartCompiled } from "./IAutoMovieGeometryPartCompiled";
import type { IAutoMovieGeometryPartInput } from "./IAutoMovieGeometryPartInput";
import type { IAutoMovieGeometryPartSpaceCompiled } from "./IAutoMovieGeometryPartSpaceCompiled";
import type { IAutoMovieGeometryPartSpaceInput } from "./IAutoMovieGeometryPartSpaceInput";
import type { IAutoMovieGeometryUnreadNamesInput } from "./IAutoMovieGeometryUnreadNamesInput";

/** Model compilation and immutable pose readers for one compiler registry. */
export namespace AutoMovieGeometryModel {
  /** Pass one thing through its declared shapes, vertices and sites together. */
  export const reshape = modelReshape;

  /** Add the physical products of an assembly whose input deferred mass. */
  export const finishPartMass = finishMass;

  /** Evaluate a changing rig form at a single control value into physical solids and mass. */
  export const evaluateRigForm = evaluateRigFormInternal;

  /** Bound surface travel of a changing rig form over a channel span and total variation. */
  export const boundRigFormChange = boundRigFormChangeInternal;

  /** Prepare a lazy, memoized solid evaluator for a link carrying changing rig forms. */
  export const prepareRigFormEvaluator = prepareRigFormEvaluatorInternal;

  /** Compute link-local mass properties for one row of a changing rig form without building a solid. */
  export const measureFormRowMass = measureFormRowMassInternal;

  /**
   * Compile a reusable part-model tree into immutable physical, kinematic and
   * provenance tables independently of authoring order.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/part-model/assemblePartModel.ts` compiles any `IAutoMoviePartUse` hierarchy into immutable geometry, sites, joints, and optional deferred mass (`mass: "omit"`) without subject-specific rules. Coverage gap noted: 8 sibling `export const` function aliases on `AutoMovieGeometryModel` (`reshape`, `finishPartMass`, `evaluateRigForm`, `boundRigFormChange`, `prepareRigFormEvaluator`, `measureFormRowMass`, `scopePartAssembly`, `scopePartResult`) are independently callable outside the `symbol: "function"` selector. Unverified at HEAD: `assemblePartModel.ts`, `scalePartGeometry.ts`, `scalePartHull.ts`, `scalePartSolids.ts`, `validatePartBand.ts`, and `validatePartGuide.ts` changed in `a1d017bdfc6` and `62489dff649` (#8814) after red engine CI run 52459461403 (`98ac3431c2c5`). Owner: Geometry implementation. Repair: verify `#8814` edits and open findings below on a green full engine CI run.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/part-model/assemblePartModel.ts`, `prepareFormIdentity.ts`, `validatePartGuide.ts`, `finishPartMass.ts`. Tests: `src/internal/part-model/assemblePartModel.test.ts`, `sharedRootComparison.test.ts` (call `AutoMovieGeometryModel.assemblePart`).
   * - Demand, early exits, staging | used | `mass: "omit"` defers world inertia tensors and principal rotations (`e7ea2afd04f` / `ebab2efc537`), analytic box/cylinder stock skips full hull builds, and `resolveCompiled` reuses immutable compiled references without rebuilding child subtrees.
   * - Independent groups, cancellation and backpressure | inapplicable | Deterministic synchronous part-tree assembly.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Closed-form rigid assembly, analytic primitive inertia, and structural validation with no simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | used | `prepareFormIdentity` interns equivalent subtree identities per assembly (`e00ead3acd6`); mirrored occurrences reverse winding and preserve provenance; `course` repeats share copy frames (`10072ef926c`). Unresolved on `#8814` scaled path: no green CI certifies scaled occurrence sharing after `a1d017bdfc6`.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Open accuracy defects documented in `.wiki/handover/7783/issue-register/review-geometry-remaining.md`: (1) `G1` (`part-model/measureGuideSeparation.ts:72-79,136-150`): dot product `2^60 + 1` at Z = `2^30` loses perpendicular lever and returns false zero separation (settled) for a 2 m gap; (2) open `#7894` scene-only follow-up: `finishPartMass` still computes full per-link tensors when a scene needs only total mass/center; (3) `#8242` `modelCourse` raw quotient spacing rounding. Owner: Geometry implementation. Repair: fix `G1` cross-product lever scaling in `measureGuideSeparation.ts`, close `#8242` course spacing bounds, and verify on green CI.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless per call with no module cache or `WeakMap`, delegating cross-request reuse to caller-supplied `resolveCompiled`/`formsOf`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | `assemblePartModel.test.ts` has deferred-mass and shared-form counts, but HEAD (`a1d017bdfc6`, `62489dff649`) has no green full engine CI run and `G1` lacks its N vs 2N scaled-Z guide control. Instancing and GPU | inapplicable | CPU model assembly. Owner: Geometry implementation. Repair: add `G1` control and verify full suite on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Produces an immutable `IAutoMovieGeometryPartCompiled` record (geometry, sites, joints, deferred mass rows) reused directly by `preparePart`, `realizePartAppearance`, `resolveCompiled`, and `scopePartAssembly` with zero module cache or `WeakMap`; appearance-only edits bypass `assemblePart` completely, while `mass: "omit"` separates mass aggregation from geometry assembly. Unverified at HEAD (`a1d017bdfc6`, `62489dff649`) on green CI. Owner: Geometry implementation. Repair: verify `#8814` assembly and reuse proofs on green CI.
   *
   * - satisfied: false
   */
  export function assemblePart(
    input: IAutoMovieGeometryPartInput,
  ): ReturnType<typeof assemblePartModel> {
    return assemblePartModel(input);
  }

  /**
   * Find declared public controls, active sizes and articulated joints that no active
   * consumer reaches in one pass over the authored part-model tree before binding strips
   * draw metadata.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/part-model/findUnreadNames.ts` inspects any authored `IAutoMoviePartUse` tree for unread public controls, active sizes, and non-passive joints without subject-specific rules or mass/mesh construction. Full engine CI run 52459461403 on `98ac3431c2c5` was red overall (3 Kinematics failures). Owner: Geometry implementation. Repair: verify on green CI with N vs 2N traversal guard.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/part-model/findUnreadNames.ts`. Tests: `src/internal/part-model/findUnreadNames.test.ts` (calls `AutoMovieGeometryModel.findUnreadNames`).
   * - Demand, early exits, staging | used | Single static declaration pass skipping mesh building, mass aggregation, and inactive `when`/choice branches.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single synchronous static AST inspection pass.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Evaluates active choices and expression references directly without geometry solving or simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | used | Visits active branches once in deterministic order without building meshes or solids.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Delegates choice/draw resolution to `drawModel`, inheriting open `#8242` / `G6` constraint-narrowing items when draws govern `when` guards. Owner: Geometry implementation. Repair: verify after `#8242` / `G6` resolution on green CI.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless pure traversal with no module cache or `WeakMap`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | No N vs 2N traversal work-count guard proves O(active nodes) visits against an unpruned control, and engine CI run 52459461403 was red overall. Instancing and GPU | inapplicable | CPU declaration check. Owner: Geometry implementation. Repair: add N vs 2N inactive-branch zero-visit guard and confirm on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless inspection pass holding no prepared query and no module cache or `WeakMap`; unaffected by appearance-only edits outside active declaration guards and recomputed only when authored tree declarations change. Unverified on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  export function findUnreadNames(
    input: IAutoMovieGeometryUnreadNamesInput,
  ): ReturnType<typeof findUnreadNamesInternal> {
    return findUnreadNamesInternal(input);
  }

  /** Give a path-independent assembly a new root and provenance while sharing its local geometry. */
  export const scopePartAssembly = scopePartAssemblyInternal;

  /** Place a settled result when its findings can be stated at the new root. */
  export const scopePartResult = scopePartResultInternal;

  /**
   * Build the forms of one bound shape in its own frame, with their volume, centre and
   * moments, beside what of its statement could not be followed.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/model-form/modelForms.ts` builds local solids, meshes, and mass properties (volume, centroid, inertia) for any bound shape declaration without subject-specific rules. Full engine CI run 52459461403 on `98ac3431c2c5` was red overall. Owner: Geometry implementation. Repair: resolve open form/loft/metaball gaps below and confirm on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/model-form/modelForms.ts`. Tests: `src/internal/model-form/modelForms.test.ts` and `src/internal/part-model/assemblePartModel.test.ts` (call `AutoMovieGeometryModel.buildForms`).
   * - Demand, early exits, staging | used | Public `buildForms` contract explicitly demands volume, centroid, and moments for the bound shape; drawing-only callers use `drawForm` instead to skip mass properties.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single-shape construction call.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Analytic primitive geometry/inertia where available and deterministic loft/CSG/mesh construction with no simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | Inherits open repeated-work items in `model-sweep` (`NM36`, `NM54` in `.wiki/handover/7783/geometry-physics-render.md`) and `G13` (`untangleLoftFaces` 3x clean-face evaluation). Owner: Geometry implementation. Repair: audit `NM36`/`NM54` and fix `G13`, proving N vs 2N counts.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Inherits open `G5` (`outlineLength` overflow) and `G1`–`G13` numeric controls in downstream shape builders; no unified public `buildForms` extreme-scale/spatial-error control on green CI. Owner: Geometry implementation. Repair: close underlying shape numeric items and verify on green CI.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless pure builder with no module cache or `WeakMap`; callers (`IAutoMovieGeometryPartInput.formsOf`) own cross-occurrence form sharing.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | No direct N vs 2N form-build allocation/operation count guard on `buildForms` on green CI. Instancing and GPU | inapplicable | CPU shape builder. Owner: Geometry implementation. Repair: add N vs 2N work-count controls and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless builder with no module cache or `WeakMap`, returning frame-local forms reusable across mirrored/transformed occurrences via `formsOf`; appearance-only edits do not invoke `buildForms`. Unverified on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  export function buildForms(
    ...input: Parameters<typeof modelForms>
  ): ReturnType<typeof modelForms> {
    return modelForms(...input);
  }

  /**
   * Draw one bound form of a leaf that reads no part under it, in its own frame.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/part-model/drawPartForm.ts` builds one display-only mesh in its local frame for any bound leaf drawing declaration without computing mass tensors or holding subject-specific rules. Unverified on green CI (run 52459461403 red overall). Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/part-model/drawPartForm.ts`. Tests: `src/internal/part-model/realizePartAppearance.test.ts` (calls `AutoMovieGeometryModel.drawForm`).
   * - Demand, early exits, staging | used | Builds display geometry only and skips mass aggregation, inertia tensors, and collision hull construction completely.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single leaf drawing call.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Analytic primitives (`plainDrawing` box/cylinder fast path `#7894`) and deterministic surface/loft meshes without simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | `plainDrawing` skips full form builder for standard boxes/cylinders (`e7ea2afd04f`), but open `NM36`/`NM54` (`model-sweep`) repeated work remains unchecked for swept drawings. Owner: Geometry implementation. Repair: verify swept drawing work counts at N vs 2N.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Inherits underlying curve/surface/sweep discretization tolerances with no public spatial-error bound test on `drawForm` over green CI. Owner: Geometry implementation. Repair: add tolerance controls and confirm on green CI.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless pure builder with no module cache or `WeakMap`; `realizePartAppearance` shares successful results via `drawingMeshCache` / caller `drawingOf`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | Full engine CI run 52459461403 was red overall; lacks public `drawForm` N vs 2N work-count guard for non-primitive drawings. Instancing and GPU | inapplicable | CPU mesh generator. Owner: Geometry implementation. Repair: add N vs 2N work-count guards and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless leaf drawing builder with no module cache or `WeakMap`, producing frame-local display meshes shared across occurrences via `IAutoMovieGeometryPartAppearanceOptions.drawingOf` without altering physical rigs or mass. Unverified on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  export function drawForm(
    ...input: Parameters<typeof drawPartForm>
  ): ReturnType<typeof drawPartForm> {
    return drawPartForm(...input);
  }

  /**
   * Resolve the sizes of a draw with its options, laws, bands, limits and constraints.
   *
   * @param measured What a declaration that carries the draw has measured of itself.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/model-draw/drawModel.ts` deterministically resolves bands, discrete choices, laws, and linear constraints for any model or space draw declaration without subject-specific rules. Unverified on green CI (run 52459461403 red overall) and has open `#8242` / `G4`–`G6` defects below. Owner: Geometry implementation. Repair: fix `G4`–`G6` and `#8242` defects and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/model-draw/drawModel.ts`, `constrainDraw.ts`, `chooseModelOptions.ts`, `modelSolve.ts`, `outlineLength.ts`. Tests: `src/internal/model-draw/drawModel.test.ts` (calls `AutoMovieGeometryModel.resolveDraw`).
   * - Demand, early exits, staging | unresolved | Open findings in `.wiki/handover/7783/issue-register/review-geometry-remaining.md`: (1) `drawModel.ts:403-421` reads `row.terms` twice via enumeration and object spread; (2) `narrowed` calls `modelBand` twice for a single published value; (3) `chooseModelOptions.ts:268-290` tracks seen options without skipping duplicate collection; (4) open-row `roundedLaw` replays solves twice per dependency even far from boundaries. Owner: Geometry implementation. Repair: deduplicate term/band reads, prune conflicting prefixes before exploring irrelevant choice axes, and certify interior intervals without replaying solves.
   * - Independent groups, shared results and proofs, cancellation and backpressure | unresolved | Incompatible first choice and mandatory last choice across N vs 2N irrelevant binary axes still trigger excessive option lookups during descent (`review-geometry-remaining.md`). Owner: Geometry implementation. Repair: add N vs 2N prefix-pruning work-count guard.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | unresolved | `modelSolve.ts` uses 17-point station scans and `1e-9`/`1e-13` tolerances instead of carrying affine coefficients directly (`G4`). Owner: Geometry implementation. Repair: fold affine coefficients directly and count station evaluations (`<= 2` on affine laws).
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | `#8242` long constraint rows recompute sums instead of maintaining suffix extrema / forward prefix (`<= 3K` visits for 8 vs 16 terms). Stable declaration/seed ordering preserved. Owner: Geometry implementation. Repair: index long constraint rows with suffix extrema and verify 8 vs 16 term visit counts.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Multiple confirmed accuracy counterexamples (`G4`, `G5`, `G6`, `#8242`): (1) `constrainDraw.ts:50-58` drops strictness on whole band `[1, 3]` with `x < 2` (samples midpoint 2 and rejects instead of picking 1) and floors raw quotients (`0.1 + 0.9 <= 1`, `3 * 0.1 <= 0.3`); (2) `drawModel.ts:238-252` treats a zero-coefficient absent optional variable differently between availability and final check; (3) `drawModel.ts:321-338` open minimum `> 1` accepts `1 - 2^-53`; (4) `G4` wide affine solve `1 + 2^-60 x = 2` on `[-1e308, 1e308]` discards exact root `2^60`; (5) `G5` `outlineLength.ts` multiplies radius by degrees before radians, overflowing `180 * 1e306` so `modelSolve` accepts `Infinity <= Infinity`; (6) `G6` `raiseModelUnit` throws uncaught `TypeError` on exponential unit `m1e+21`. Owner: Geometry implementation. Repair: fix all six defects with independent controls in `drawModel.test.ts`, `modelSolve.test.ts`, `outlineLength.test.ts`, and `combineModelUnits.test.ts`.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless pure solver with no module cache or `WeakMap`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | Existing `drawModel.test.ts` only checks `fixed` getters and accepts constant midpoint on wide draws (`review-geometry-remaining.md`); missing discriminating N vs 2N term, choice-descent, and solver-station guards. Instancing and GPU | inapplicable | CPU parametric draw solver. Owner: Geometry implementation. Repair: add the discriminating N vs 2N work-count tests listed in `review-geometry-remaining.md`.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless pure draw resolver holding no prepared query and no module cache or `WeakMap`; unaffected by appearance or mass edits unless a draw reads measured geometry/mass inputs. Has open `G4`–`G6` / `#8242` defects and unverified green CI. Owner: Geometry implementation. Repair: resolve `#8242` / `G4`–`G6` and verify on green CI.
   *
   * - satisfied: false
   */
  export function resolveDraw(
    ...input: Parameters<typeof drawModel>
  ): ReturnType<typeof drawModel> {
    return drawModel(...input);
  }

  /**
   * Tell whether something stands under the options that are chosen.
   *
   * @param tell Hears of a test on an axis without a choice, and of tests that no choice meets together.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/family/holdsChoice.ts` evaluates boolean option-guard predicates against chosen discrete option values for any declaration without subject-specific rules. Unverified on green CI (run 52459461403 red overall). Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/family/holdsChoice.ts`. Tests: `src/internal/family/holdsChoice.test.ts` (calls `AutoMovieGeometryModel.holdsChoice`).
   * - Demand, early exits, closed forms, stable order, reuse | used | Short-circuits option checks deterministically with zero global cache and emits findings via `tell` only on invalid/contradictory guards.
   * - Staging, independent groups, cancellation, solving, simulation, representation, simplify, approximation, final errors, instancing, GPU | inapplicable | Pure discrete boolean guard predicate.
   * - Count | unresolved | Full engine CI run 52459461403 was red overall; no N vs 2N guard-clause work-count test exists. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless boolean predicate with no prepared query and no module cache or `WeakMap`; invariant to appearance, geometry, and mass edits. Unverified on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  export function holdsChoice(
    ...input: Parameters<typeof holdsChoiceInternal>
  ): boolean {
    return holdsChoiceInternal(...input);
  }

  /**
   * Evaluate an expression of a part over bound values and their units.
   *
   * @param expectedUnit The unit that the place of the expression needs. Absent, any will do.
   * @returns The number, or a finding where a quantity is not bound or its unit does not fit.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/part-model/evaluatePartExpression.ts` -> `src/internal/model-draw/modelArithmetic.ts` evaluates dimensional expressions over bound values and units for any part declaration without subject-specific rules. Unverified on green CI (run 52459461403 red overall) and has open `#8242` / `G6` findings below. Owner: Geometry implementation. Repair: fix unit-exponent and error-propagation gaps below and confirm on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/part-model/evaluatePartExpression.ts`, `src/internal/model-draw/modelArithmetic.ts`, `raiseModelUnit.ts`, `readUnitPowers.ts`. Tests: `src/internal/part-model/evaluatePartExpression.test.ts`, `src/internal/model-draw/modelArithmetic.test.ts` (call `AutoMovieGeometryModel.evaluatePartExpression`).
   * - Demand, early exits, staging | used | Evaluates only nodes in the requested expression tree and returns structured findings on missing variables or unit mismatch.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single-expression tree evaluation.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Direct closed-form binary64 expression evaluation (`floor`, strict comparisons `#8389`, dimensional arithmetic) without simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | No work-count guard proves shared-quantity subexpressions evaluate once per path-free reader across N vs 2N leaves (`review-geometry-remaining.md`). Owner: Geometry implementation. Repair: add N vs 2N shared-leaf count control.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Open `#8242` / `G6` defects: (1) `raiseModelUnit.ts` / `readUnitPowers.ts` produce exponential unit strings like `m1e+21` that throw uncaught `TypeError` on division instead of returning an attributed finding; (2) `modelArithmetic` returns `{ value, unit }` without propagated rounding error bounds for `0.1 + 0.2` vs `0.3`, square-root cancellation, or inverse trig near `+/-1`. Owner: Geometry implementation. Repair: preserve exponent vectors (or reject unsupported exponents with a finding), propagate rounding enclosures per `#8242`, and test boundary cases.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless pure evaluator with no module cache or `WeakMap`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | Missing N vs 2N expression-node and unit-parse work-count controls on green CI. Instancing and GPU | inapplicable | CPU arithmetic evaluator. Owner: Geometry implementation. Repair: add N vs 2N work-count guards and confirm on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless pure evaluator with no prepared query and no module cache or `WeakMap`; recomputes directly from supplied `values`/`units` and is unaffected by unrelated appearance or mass changes. Unverified on green CI. Owner: Geometry implementation. Repair: fix `G6` / `#8242` and verify on green CI.
   *
   * - satisfied: false
   */
  export function evaluatePartExpression(
    expression: IAutoMovieModelDeclaration.IExpression<string>,
    values: Readonly<Record<string, number>>,
    units: Readonly<Record<string, string>>,
    expectedUnit?: string,
  ): IAutoMovieResult<
    number,
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    number | null
  > {
    return modelResult("model.bind", (): number =>
      evaluatePartExpressionInternal(expression, values, units, expectedUnit));
  }

  /**
   * Prepare an immutable pose, solid and drive-inertia reader over one compiled
   * part-model record.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/part-model/preparePartReader.ts` prepares a demand-scoped pose, link-frame, solid, web, and drive-inertia reader for any compiled part-model hierarchy without subject-specific rules. Unverified at HEAD: `preparePartReader.ts` changed in `a1d017bdfc6` (#8814) after red engine CI run 52459461403 (`98ac3431c2c5`). Owner: Geometry implementation. Repair: verify `#8814` scaling edits and lazy law/inertia counts on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/part-model/preparePartReader.ts`. Tests: `src/internal/part-model/preparePartReader.test.ts` (calls `AutoMovieGeometryModel.preparePart`).
   * - Demand, early exits, staging | used | Pre-computes `poseTargets` ancestor joints of requested ports/controls only; defers `lawsByTarget`, `lawsByLeader`, `latchesByLocked`, per-law compilation (`compiledLaws`), web preparation, and per-control `driveInertia` to first demand (`1153dad66ec` reduced unrelated row reads to 1/1 and slide rotation reads to validation-only).
   * - Independent groups, shared results and proofs | used | `collectActiveLaws` traces backward/forward active law closure instead of evaluating all compiled laws on every pose; `driveInertia` transforms centers only for the driven subtree and caches per demanded joint on the reader.
   * - Cancellation and backpressure | inapplicable | Synchronous reader preparation and instant evaluation.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Closed-form forward kinematics along parent chains and analytical parallel-axis inertia aggregation without simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | `preparePartReader` builds `jointById` and `restCoords` over all compiled joints/channels eagerly even when only one port/link is queried; `solids(values)` evaluates all compiled collision solids rather than offering a link-filtered slice. Stable declared order preserved for findings and solids. Owner: Geometry implementation. Repair: verify whether lazy joint/channel indexing saves work on large rigs with narrow port requests, and confirm `#8814` scaled solids on green CI.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | No green CI verifies composed pose/solid/drive-inertia accuracy after `#8814` scaling (`a1d017bdfc6`) or checks `G9` `prepareJointValues` tolerance bounds. Owner: Geometry implementation. Repair: verify on green CI and check `G9` tolerance bounds.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Caller-owned reader handle with zero module cache or `WeakMap`, releasing all cached law/inertia/web tables when discarded.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | `preparePartReader.test.ts` verifies 8/16 fixed/moving hinge/slide drive-inertia counts (`1153dad66ec`), but HEAD (`a1d017bdfc6`) is unverified on green CI and lacks peak/retained byte and repeated-`pose` allocation counts. Instancing and GPU | inapplicable | CPU kinematic reader. Owner: Geometry implementation. Repair: confirm on green CI and add allocation bounds.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Prepares reusable ancestor target sets, lazy law/latch adjacency maps, lazy web evaluators, and per-joint `driveInertia` on one caller-owned reader handle with no global cache; survives appearance-only edits completely (since `realizePartAppearance` does not alter `compiled`), while geometry or mass edits construct a fresh `compiled` and reader. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  export function preparePart(
    compiled: IAutoMovieGeometryPartCompiled,
    request: IAutoMoviePartPoseRequest,
  ): ReturnType<typeof preparePartReader> {
    return preparePartReader(compiled, request);
  }

  /**
   * Count independently movable joint axes from the compiled laws and stated rig.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/model-runtime/modelFreedoms.ts` counts independent movable joint degrees of freedom from any compiled joints, laws, and stated rig without subject-specific rules or mesh/mass reads. Unverified on green CI (run 52459461403 red overall). Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/model-runtime/modelFreedoms.ts`. Tests: `src/internal/part-model/assemblePartModel.test.ts` (calls `AutoMovieGeometryModel.partFreedoms`).
   * - Demand, early exits, staging | used | Reads only `compiled.joints`, `compiled.laws`, and `compiled.statedRig`, skipping geometry, sites, and mass completely.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single synchronous degree-of-freedom count.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Exact discrete graph/dependency count over joints and coupling laws without simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | used | Deterministic single pass preserving declared joint order.
   * - Simplify inner calculations, bound approximation error, check final errors once | inapplicable | Pure integer degree-of-freedom count.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless pure function with no module cache or `WeakMap`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | No N vs 2N joint/law count guard verifies linear complexity and engine CI run 52459461403 was red overall. Instancing and GPU | inapplicable | CPU DOF counter. Owner: Geometry implementation. Repair: add N vs 2N guard and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless DOF counter holding no prepared query and no global cache; invariant to appearance, geometry, and mass edits that leave joints and laws unchanged. Unverified on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  export function partFreedoms(
    compiled: IAutoMovieGeometryPartCompiled,
  ): IAutoMovieModelProducts["freedoms"] {
    return modelFreedoms(compiled.joints, compiled.laws, compiled.statedRig);
  }

  /**
   * Prepare the immutable space solids once for all openings in that space.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/part-model/prepareOpeningBlockers.ts` filters static space collision solids overlapping an opening's wall-plane XY window for any compiled space without subject-specific rules. Unverified on green CI (run 52459461403 red overall). Owner: Geometry implementation. Repair: fix O(M*N) linear scan below and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/part-model/prepareOpeningBlockers.ts` -> `preparePhysicalShapeBounds`. Tests: `src/internal/part-model/resolvePartSpace.test.ts` (calls `AutoMovieGeometryModel.prepareOpeningBlockers`).
   * - Demand, early exits, staging | used | Pre-prepares `preparePhysicalShapeBounds(solid)` once per solid and returns `[]` immediately when `solids` or `basePassage` is empty.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Synchronous static solid filter.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Exact oriented AABB projection into wall space (`bounds(toWall)`); no simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | Queries linearly scan EVERY prepared solid in `entries` (`for (const { solid, bounds, pad } of entries)`) on every opening with zero world-space BVH broadphase (`collisionIndex`). Counterexample: M openings in a space with N vs 2N distant solids perform O(M * N) `bounds(toWall)` evaluations instead of O(M * log N) world-AABB pruning. Preserves declared solid order. Owner: Geometry implementation. Repair: precompute world AABBs into `collisionIndex` (or wall-slab broadphase) and add N vs 2N solid-visit work-count guards.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Hardcodes `pad = solid.radius * 0.01` (`prepareOpeningBlockers.ts:16`, assuming a 24-gon circumscription error `< 1%`) without tying `pad` to the actual polygonization constant shared with `projectPhysicalShapeToXY`, and omits wall-depth Z pruning in the prepared filter. Recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, approximation fits | inapplicable | Direct AABB projection. Owner: Geometry implementation. Repair: derive `pad` from the shared circle-polygonization constant and test grazing spheres/capsules.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless factory returning a caller-owned closure with no module cache or `WeakMap`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | No N vs 2N distant-solid visit count guard exists against a linear scan control. Instancing and GPU | inapplicable | CPU blocker filter. Owner: Geometry implementation. Repair: add N vs 2N solid-visit work-count guard.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Prepares per-solid `preparePhysicalShapeBounds` closures once for all openings in a space with no global cache; survives appearance and mass edits and invalidates cleanly when rebuilt for solid geometry edits. Lacks world-space BVH pruning and N vs 2N proof on green CI. Owner: Geometry implementation. Repair: add world-AABB broadphase and N vs 2N proof.
   *
   * - satisfied: false
   */
  export function prepareOpeningBlockers(
    solids: readonly IAutoMoviePhysicalShape[],
  ): ReturnType<typeof prepareBlockers> {
    return prepareBlockers(solids);
  }

  /**
   * Read the free wall polygons for successive states of one installed opening.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/part-model/preparePartOpeningPassage.ts` prepares static wall-cut polygons and carried-blocker projections to evaluate passable 2D wall polygons across control states for any installed opening without subject-specific rules. Unverified at HEAD (`a1d017bdfc6` updated `#8814` scaled opening passage paths after red engine CI run 52459461403). Owner: Geometry implementation. Repair: resolve per-state projection/boolean findings below and confirm on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/part-model/preparePartOpeningPassage.ts` -> `preparePartReader`, `projectPhysicalShapeToXY`, `combinePlanarRegions`. Tests: `src/internal/part-model/resolvePartSpace.test.ts` (calls `AutoMovieGeometryModel.preparePartOpeningPassage`).
   * - Demand, early exits, staging | used | Pre-prepares `preparePartReader`, wall inverse frames (`modelToWall`, `worldToWall`), static `carried` blocker projections, and static `base ∩ cut` `passage` once before returning the state reader; skips boolean `difference` when `blockers.length === 0`.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single-opening state query.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Exact 2D planar polygon clipping (`combinePlanarRegions`) over wall-projected physical solids; no simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | On every state call, `prepared.value.solids(knownState)` evaluates ALL solids of the opening model (including static frame/casing solids whose projections never move with controls) and re-runs `projectPhysicalShapeToXY` on every solid every time! Counterexample: querying K states on an opening model with N fixed frame solids and 1 moving door leaf re-projects all N fixed solids K times instead of projecting fixed solids once during preparation. Owner: Geometry implementation. Repair: partition fixed vs control-dependent solids during `preparePartOpeningPassage`, project fixed solids once, and add N vs 2N fixed-solid projection count guards.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | No green CI verifies `#8814` scaled opening passage projections (`a1d017bdfc6`) or bounds circle-polygonization error on curved blockers (`projectPhysicalShapeToXY`) against spatial error limits. Recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, approximation fits | inapplicable | Exact planar polygon boolean over projected shapes. Owner: Geometry implementation. Repair: verify `#8814` scaled passage proofs on green CI.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Caller-owned reader handle with no module cache or `WeakMap`, releasing prepared reader and projections when discarded.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | No N vs 2N state-query work-count guard proves zero re-projection of `carried` and fixed solids across repeated state queries on green CI. Instancing and GPU | inapplicable | CPU 2D passage query. Owner: Geometry implementation. Repair: add N vs 2N state-query projection count guards.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Prepares `preparePartReader`, `modelToWall`/`worldToWall` transforms, `carried` extra-blocker projections, and static `passage` polygons once per opening handle with no global cache; survives appearance, mass, and control-state changes, requiring fresh preparation when wall cut, opening model, or `extraBlockers` change. Currently re-projects fixed opening-model solids on every state read and lacks green CI verification after `#8814`. Owner: Geometry implementation. Repair: pre-project fixed opening-model solids once and verify on green CI.
   *
   * - satisfied: false
   */
  export function preparePartOpeningPassage(
    opening: IAutoMovieGeometryPartSpaceCompiled.IOpening,
    extraBlockers?: readonly IAutoMoviePhysicalShape[],
  ): ReturnType<typeof preparePassage> {
    return preparePassage(opening, extraBlockers);
  }

  /**
   * Realize the display model of a compiled part-model honoring per-occurrence
   * detail intent and optional planar G0/G1 visual seams without altering physical
   * layout, mass, sites or collision solids.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/part-model/realizePartAppearance.ts` produces display-only `IAutoMovieModel` meshes for any compiled part-model honoring low/high detail and planar visual seams without mutating physical layout, mass, sites, or collision solids and without subject-specific rules. Unverified at HEAD: `realizePartAppearance.ts` changed in `a1d017bdfc6` (#8814) after red engine CI run 52459461403 (`98ac3431c2c5`). Owner: Geometry implementation. Repair: resolve low-detail copy and finish-keying findings below and confirm on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/part-model/realizePartAppearance.ts`, `drawPartSeams.ts`, `provePartSeam.ts`. Tests: `src/internal/part-model/realizePartAppearance.test.ts`, `assemblePartModel.test.ts` (call `AutoMovieGeometryModel.realizePartAppearance`).
   * - Demand, early exits, staging | unresolved | Unconditionally clones every part (`compiled.scene.parts.map(p => ({ ...p }))`), copies `compiled.scene.materials`, builds `indexByPartId`, and allocates `identify`/`drawingMeshCache`/`finishes` even when all occurrences resolve to `"low"` detail and zero seams are declared! Counterexample: realizing an N-part low-detail model with no seams allocates N cloned part objects and an N-entry map before returning unchanged meshes. Owner: Geometry implementation. Repair: fast-path all-low seam-free requests with zero cloning/map construction and add a work-count guard.
   * - Independent groups, shared results and proofs | used | Shares identical successful drawings via `prepareFormIdentity` (`drawingMeshCache`) and `options.drawingOf`, and caches finish surfaces across matching cells; `provePartSeam` (`b6d6e76b16f`) avoids triangle index reads on certified level rings.
   * - Cancellation and backpressure | inapplicable | Single synchronous display realization pass.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Deterministic mesh realization, finish evaluation, and seam lofting without simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | Uses `JSON.stringify(occ.path)` per occurrence (line 88) and `JSON.stringify([cell.half, cell.middle, cell.wall])` per finish cell (line 219) as map keys; allocates `transformMesh` copy per mirrored/scaled occurrence. Open `NM33` drawing-finish repeated-work row in `.wiki/handover/7783/geometry-physics-render.md` remains open. Owner: Geometry implementation. Repair: replace `JSON.stringify` finish keys with structured numeric comparison/interning and audit `NM33`.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | `b6d6e76b16f` fixed `#8497` drawn-facet self-crossing in `provePartSeam`, and `a1d017bdfc6` updated `#8814` scaling, but HEAD has no green full engine CI run confirming scaled display realization and seam bounds. Owner: Geometry implementation. Repair: verify `#8814` scaled appearance and seam bounds on green CI.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless per call with no module cache or `WeakMap`, leaving `compiled` completely immutable and delegating cross-request mesh sharing to `options.drawingOf`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | Lacks low-detail zero-clone count guard and green CI verification of `a1d017bdfc6`. Instancing and GPU | inapplicable | CPU display-model realization. Owner: Geometry implementation. Repair: add low-detail zero-clone guard and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless appearance realization consuming an immutable `compiled` part-model without mutating or rebuilding geometry/mass/kinematic tables, and reusing caller-supplied `options.drawingOf` with zero global cache; appearance-only edits rerun `realizePartAppearance` alone while physical readers (`preparePart`) stay intact. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  export function realizePartAppearance(
    compiled: IAutoMovieGeometryPartCompiled,
    options?: IAutoMovieGeometryPartAppearanceOptions,
  ): ReturnType<typeof realizePartAppearanceInternal> {
    return realizePartAppearanceInternal(compiled, options);
  }

  /**
   * Weigh what lies in each room of a compiled part model whose contents state a density or
   * a mass, over the share that is full.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/model-runtime/modelFills.ts` computes static fill mass and centroid for rooms of any compiled part model without subject-specific rules, skipping rooms without density/mass. Unverified on green CI (run 52459461403 red overall). Owner: Geometry implementation. Repair: check duplicate `fillVessel` call noted in handover and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/model-runtime/modelFills.ts` -> `fillVessel`. Tests: `src/internal/part-model/assemblePartModel.test.ts` (calls `AutoMovieGeometryModel.measurePartFills`).
   * - Demand, early exits, staging | unresolved | `.wiki/handover/7783/geometry-physics-render.md` flags `modelFills.ts:129` and `resolveFillOutput.ts:96` calling `fillVessel` twice for the same vessel across the fill pipeline instead of sharing one prepared fill volume/level evaluation. Owner: Geometry implementation. Repair: share one `fillVessel` evaluation across `modelFills` and `resolveFillOutput` and add a single-evaluation count guard.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Synchronous fill mass computation per room.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Exact static hydrostatic level/volume integration without fluid dynamics simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | used | Processes declared rooms in deterministic order.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | No public test checks fill mass/level tolerances at extreme densities/scales or on green CI. Owner: Geometry implementation. Repair: add extreme-scale fill controls and confirm on green CI.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless per call with no module cache or `WeakMap`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | No N vs 2N room/fill work-count guard proves single `fillVessel` evaluation per vessel. Instancing and GPU | inapplicable | CPU hydrostatic fill calculation. Owner: Geometry implementation. Repair: add N vs 2N fill-evaluation count guard.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless fill measurement holding no prepared query and no module cache or `WeakMap`; unaffected by appearance-only edits and recomputed when room vessel geometry or fill density/share changes. Unverified on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  export function measurePartFills(
    compiled: { readonly scene: Parameters<typeof modelFills>[0] },
  ): IAutoMovieResult<
    IAutoMovieModelProducts["fills"],
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    IAutoMovieModelProducts["fills"] | null
  > {
    return modelResult("model.output", (issues) => modelFills(compiled.scene, issues));
  }

  /**
   * Compile and resolve a reusable `IAutoMoviePartSpace` hierarchy, including nested
   * child spaces, wall opening installations and active staging replacement suppression.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/part-model/resolvePartSpace.ts` resolves any `IAutoMoviePartSpace` hierarchy, nested repeats, ways, openings, and active staging replacements without subject-specific rules. Unverified at HEAD: `resolvePartSpace.ts`, `bindPartSpaceQuantities.ts`, `scalePartSpacePayload.ts`, and `scopePartAssembly.ts` changed in `a1d017bdfc6` (#8814) after red engine CI run 52459461403 (`98ac3431c2c5`). Owner: Geometry implementation. Repair: verify `#8814` edits and incremental edit reuse on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/part-model/resolvePartSpace.ts`, `resolvePartWays.ts`, `bindPartSpaceQuantities.ts`. Tests: `src/internal/part-model/resolvePartSpace.test.ts` (calls `AutoMovieGeometryModel.resolvePartSpace`).
   * - Demand, early exits, staging | used | Supports `mass: "omit"` deferral, `replacedPaths` static-geometry suppression, `assembleUse`/`resolveCompiled` reuse, and `previous` incremental child-frame reuse; `resolvePartWays` (`7c0d98f46d1`) cuts each distinct rail outline once across repeated rotated placements.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Synchronous space hierarchy compilation.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Closed-form rigid hierarchy composition, course expansion, and wall-opening installation without simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | Inherits `bindPartSpaceQuantities` unmemoized recursive `spaceTreeHasQuantities*` (`O(D^2)` in tree depth) and `expandPartSpaceRepeat` raw `Math.floor(len / spacing)` (`#8242`); HEAD `#8814` uniform scaling (`a1d017bdfc6`) has no green CI confirmation. Preserves literal occurrence path order (`191410d76d9`). Owner: Geometry implementation. Repair: memoize subtree-quantity flags, fix span-count rounding, and verify on green CI.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Unverified on green CI after `#8814` scaling (`a1d017bdfc6`) and inherits `#8242` span/draw rounding items. Owner: Geometry implementation. Repair: verify scaled space placement/opening bounds on green CI.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless per call with no module cache or `WeakMap`, delegating cross-request reuse to caller-owned `previous`, `assembleUse`, `resolveCompiled`, and `formsOf`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | `resolvePartSpace.test.ts` checks 16/32 binding visits and rail hull counts, but HEAD (`a1d017bdfc6`) is unverified on green CI and lacks N vs 2N `previous` local-edit partial-rebuild count guards. Instancing and GPU | inapplicable | CPU space compiler. Owner: Geometry implementation. Repair: add N vs 2N incremental-edit reuse guard and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Accepts optional caller-owned `previous` compiled space plus `assembleUse`/`resolveCompiled`/`formsOf` to reuse unchanged child frames and compiled parts with zero global cache; appearance-only edits bypass `resolvePartSpace`, while `mass: "omit"` defers mass aggregation. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify incremental edit/revert reuse on green CI.
   *
   * - satisfied: false
   */
  export function resolvePartSpace(
    input: IAutoMovieGeometryPartSpaceInput,
  ): ReturnType<typeof resolvePartSpaceInternal> {
    return resolvePartSpaceInternal(input);
  }

  /**
   * Compute remaining passable 2D polygons in wall-plane metres (`+X` across, `+Y` up)
   * for one resolved opening at the requested control state and optional extra blockers.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/part-model/evaluatePartOpeningPassage.ts` delegates directly to `preparePartOpeningPassage(opening, extraBlockers)(state)` for any resolved opening without subject-specific rules. Unverified at HEAD (`a1d017bdfc6` updated `#8814` scaled opening passage proofs after red engine CI run 52459461403). Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/part-model/evaluatePartOpeningPassage.ts` -> `preparePartOpeningPassage`. Tests: `src/internal/part-model/resolvePartSpace.test.ts` (calls `AutoMovieGeometryModel.evaluatePartOpeningPassage`).
   * - Demand, early exits, staging | unresolved | One-shot convenience wrapper always builds a fresh `preparePartReader`, `invertFrame` transforms, `carried` projections, and `base ∩ cut` intersection per call (callers checking multiple states must use `preparePartOpeningPassage`); inherits fixed-solid re-projection gap from `preparePartOpeningPassage`. Owner: Geometry implementation. Repair: ensure multi-state callers use `preparePartOpeningPassage` and verify single-shot cost bounds.
   * - Independent groups, shared results and proofs, cancellation, declared motion, closed forms, solving, simulation, representation, simplify, approximation, final errors, reuse, count, instancing, GPU | unresolved | Inherits `preparePartOpeningPassage` assessment and unverified `#8814` HEAD (`a1d017bdfc6`) CI status. Owner: Geometry implementation. Repair: confirm on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless one-shot wrapper discarding its internal `preparePartOpeningPassage` handle on return with no module cache or `WeakMap`; multi-state callers should retain `preparePartOpeningPassage`. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  export function evaluatePartOpeningPassage(
    opening: IAutoMovieGeometryPartSpaceCompiled.IOpening,
    state: Readonly<Record<string, number>>,
    extraBlockers?: readonly IAutoMoviePhysicalShape[],
  ): ReturnType<typeof evaluatePartOpeningPassageInternal> {
    return evaluatePartOpeningPassageInternal(opening, state, extraBlockers);
  }

  /**
   * Measure the axis-aligned rest bounding box of a model's parts in model coordinates.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/model-runtime/restExtent.ts` computes the rest-pose model-space AABB over any list of model parts without subject-specific rules or mass reads. Contract gap: throws `RangeError` on empty `parts` instead of returning a structured result/finding, and has no direct public `AutoMovieGeometryModel.restExtent` test in `packages/geometry`. Engine CI run 52459461403 was red overall. Owner: Geometry implementation. Repair: add public tests and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/model-runtime/restExtent.ts` -> `partSpans`. Tests: internal `model-runtime` tests only; no direct public `AutoMovieGeometryModel.restExtent` test.
   * - Demand, early exits, staging | used | Reads each part's geometry vertices/extents along the 3 cardinal axes in one pass without building collision hulls or mass properties.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single synchronous linear bounding pass.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Exact closed-form transformed extent min/max per part; no simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | used | Shares module-constant `AXES` tuple and reads each vertex once in part order.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | No public test checks extreme-scale transforms or rotated non-uniform scales on `restExtent` over green CI. Recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, approximation fits | inapplicable | Direct exact min/max. Owner: Geometry implementation. Repair: add public extreme-scale and rotated-transform tests.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless pure function with no module cache or `WeakMap`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | No public N vs 2N vertex-read work-count guard proves single-pass reading on green CI. Instancing and GPU | inapplicable | CPU bounding box. Owner: Geometry implementation. Repair: add public N vs 2N vertex-read guard.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless measurement holding no prepared query and no global cache; unaffected by appearance or mass edits and recomputes only when part geometry or transforms change. Missing public export tests and green CI verification. Owner: Geometry implementation. Repair: add public tests and verify on green CI.
   *
   * - satisfied: false
   */
  export function restExtent(
    parts: readonly Pick<IAutoMovieModelPart, "geometry" | "transform">[],
  ): IAutoMovieModelProducts.IExtent {
    return restExtentInternal(parts);
  }

  /**
   * Assemble a generic generated model payload (parts, prebuilt meshes with skin/UV/morph
   * attributes, materials, rig, bone attachments, outputs and fits) through the shared
   * `assembleModel` kernel without requiring a compiler session.
   *
   * Handles any hierarchy, preserves vertex identity, skin weights and bone-local transforms,
   * validates rig and reference consistency in one pass without mass aggregation, and returns
   * a usable partial model beside ordered findings (or `null` when no readable part remains).
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/model-runtime/assembleSceneModel.ts` -> `assembleModel.ts` assembles any generic model payload (meshes, materials, rig, attachments, outputs) without subject-specific rules, compiler sessions, or mass aggregation. Unverified on green CI (run 52459461403 red overall). Owner: Geometry implementation. Repair: resolve open `model-runtime` findings below and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/model-runtime/assembleSceneModel.ts`, `assembleModel.ts`, `closureRows.ts`, `makeTravels.ts`. Tests: `src/internal/model-runtime/assembleModel.test.ts`, `src/internal/model-runtime/assembleSceneModel.test.ts` (call `AutoMovieGeometryModel.assembleModel`).
   * - Demand, early exits, staging | used | Skips mass aggregation completely on geometry/rig assembly (`modelMass` returns empty early without physics); returns usable partial models beside ordered findings; `533fe78b0a1` reduced reversed-joint parent reads (`152/560` -> `<= 48/96`) and affordance probes (`48/192` -> `8/16`).
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single synchronous model assembly pass.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Deterministic hierarchy folding, travel-path preparation, and closure tabulation without simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | Open stations/repeat optimization in `.wiki/handover/7783/geometry-edit-reuse-7784.md`: `expandModel:94` -> `placeModel` -> `assembleModel:313` -> `modelJoints:130` -> `makeTravels:36` re-prepares repeated travel paths instead of preparing each successful repeat once by original ordinal. Preserves declared finding and sweep order. Owner: Geometry implementation. Repair: prepare each successful repeat once in `makeTravels` / `modelJoints` and count preparations in assembly.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Open `G12` (`closureRows.ts:15-88` and `findDeadCentre.ts:23-35` in `.wiki/handover/7783/issue-register/review-geometry-remaining.md`): (1) `closureRows` checks only 3 interior samples per step and can miss a `1.0` opening between dyadic stations without a curvature/derivative bound; (2) `findDeadCentre` re-reads the middle point on a zero turn (`4N/8N` reads instead of `3N/6N`). Also `G19` (`formulaRows.ts:154` 52 halvings) remains open. Owner: Geometry implementation. Repair: reuse unchanged midpoint in `findDeadCentre`, bound linear closure branches or distinguish rank loss/exhausted refinement in `closureRows`, and verify `G19`.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless pure assembly with no module cache or `WeakMap`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | Existing tests cover `533fe78b0a1` fold/site bounds, but lack `G12` `3N/6N` dead-centre read counts, `makeTravels` single-preparation counts, and green full engine CI. Instancing and GPU | inapplicable | CPU model assembly. Owner: Geometry implementation. Repair: add `G12` and `makeTravels` work-count guards and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless pure assembly returning an immutable compiled scene model with no module cache or `WeakMap`; downstream `modelReader` prepares pose/line/solid readers over the assembled model. Unverified on green CI with open `makeTravels` and `G12` findings. Owner: Geometry implementation. Repair: resolve `G12` / `makeTravels` and verify on green CI.
   *
   * - satisfied: false
   */
  export function assembleModel(
    input: IAutoMovieCompilerModelProvider.IAssembly,
  ): ReturnType<typeof assembleSceneModel> {
    return assembleSceneModel(input);
  }

  /**
   * Register the reads of models in one session.
   *
   * @param providers Who calculates the products of declarations that this package does not
   *   know. Absent, only models and garments are read.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/model-runtime/installModel.ts` registers deterministic model compilation, product projection, and reader preparation in the caller's `IAutoMovieCompilerRegistry` without subject-specific rules, delegating unknown declaration families to injected `providers`. No direct public `AutoMovieGeometryModel.install` test exists in `packages/geometry` (only internal `installModel.test.ts`), and engine CI run 52459461403 was red overall. Owner: Geometry implementation. Repair: add public `AutoMovieGeometryModel.install` tests and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/model-runtime/installModel.ts` -> `assembleModel`, `modelReader`, `layModelTables`. Tests: `src/internal/model-runtime/installModel.test.ts` (internal import only).
   * - Demand, early exits, staging, shared results and proofs | used | Registers separate product stages (`solids`, `mass`, `lines`, `pose`, `extent`) so readers requesting geometry or sites alone skip unused mass/fill/line work (`6b3c2661f76` preserved provider lines/materials cleanly); delegates caching to compiler registry.
   * - Independent groups, cancellation and backpressure | inapplicable | Registered synchronous compilation services under compiler scheduling.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Deterministic assembly and prepared model readers without simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | Inherits open `assembleModel` (`G12`, `makeTravels`) and `modelFills` duplicate `fillVessel` items; no public `AutoMovieGeometryModel.install` test verifies copy/read counts. Owner: Geometry implementation. Repair: resolve inherited `model-runtime` findings and add public installer tests.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Inherits `assembleModel` (`G12`, `G19`) and `model-draw` (`G4`–`G6`) accuracy items; unverified on green CI. Owner: Geometry implementation. Repair: resolve inherited items and verify on green CI.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stores retained compilation products exclusively in caller-provided `IAutoMovieCompilerRegistry` with zero module cache or `WeakMap`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | Missing public `AutoMovieGeometryModel.install` N vs 2N cold-vs-repeat and local-edit invalidation work-count guards on green CI. Instancing and GPU | inapplicable | CPU compiler-registry installer. Owner: Geometry implementation. Repair: add public reuse/invalidation count guards.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Registers staged model compilation and prepared `modelReader` services inside the caller's `IAutoMovieCompilerRegistry` with no module cache or `WeakMap`, separating appearance/geometry/mass products so unaffected tables survive edits. Missing public export tests proving zero rebuilds on appearance/mass edits and exact revert parity on green CI. Owner: Geometry implementation. Repair: add public edit/revert tests on `AutoMovieGeometryModel.install`.
   *
   * - satisfied: false
   */
  export function install(
    registry: IAutoMovieCompilerRegistry, providers: readonly IAutoMovieCompilerModelProvider[] = [],
  ): ReturnType<typeof installModel> {
    return installModel(registry, providers);
  }
}
