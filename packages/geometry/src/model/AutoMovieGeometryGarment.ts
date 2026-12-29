import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentControl,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentSolver,
  IAutoMovieGarmentTopology,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { coarsenGarment } from "../internal/garment-cut/coarsenGarment";
import { collectSectionNames } from "../internal/garment-cut/collectSectionNames";
import { heldGarmentParticles } from "../internal/garment-cut/heldGarmentParticles";
import { installCut } from "../internal/garment-cut/installCut";
import { measureGarmentThickness } from "../internal/garment-cut/measureGarmentThickness";
import { nameGarmentPart } from "../internal/garment-cut/nameGarmentPart";
import { placeGarmentSolids } from "../internal/garment-cut/placeGarmentSolids";
import { readGarmentSite } from "../internal/garment-cut/readGarmentSite";
import { resolveGarmentSite } from "../internal/garment-cut/resolveGarmentSite";
import { rimWeights as computeRimWeights } from "../internal/garment-cut/rimWeights";
import { finishGarments } from "../internal/garment-finish/finishGarments";

/** Flat garment construction shared with the dressing compiler. */
export namespace AutoMovieGeometryGarment {
  /** The measured sections to request, in order of first use in the figures. */
  export const sectionNames = collectSectionNames;

  /**
   * Measure each draw triangle's full thickness in metres, including its own
   * material and plies. The maximum over an empty cut is the base thickness.
   * For a ply field, stacks gives the mean ply count on each triangle.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/garment-cut/measureGarmentThickness.ts` computes static triangle thickness and ply stacks for any garment pattern and topology without subject-specific rules. Coverage gap noted: sibling alias `AutoMovieGeometryGarment.sectionNames` (`export const` on line 28) is independently callable outside the `symbol: "function"` selector. Unverified on green CI (run 52459461403 red overall). Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/garment-cut/measureGarmentThickness.ts`. Tests: `src/internal/garment-cut/measureGarmentThickness.test.ts` (calls `AutoMovieGeometryGarment.measureThickness`).
   * - Demand, early exits, staging, copy avoidance | used | Returns `{ base, maximum: base }` without allocating `faces` or `stacks` when `indices` is empty or neither `plies` nor panel thickness overrides exist; allocates `faces` lazily only when a triangle differs from `base`.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single-pass linear scan over triangles.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Closed-form centroid barycentric mean `(a + b + c) / 3` with overflow-safe power-of-two rescaling `((a/4 + b/4 + c/4) / 3) * 4`; no simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, stable order | used | Writes packed `Float64Array` buffers in declared draw-triangle order; note minor `[a, b, c]` temporary tuple allocation per triangle when `plies` is present.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Guards `a + b + c === Infinity`, but `(overrides.get(...) ?? base) * stack` can still overflow without a finding and no test verifies negative/`NaN` ply or base inputs on green CI. Recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, approximation fits | inapplicable | Direct linear centroid formula. Owner: Geometry implementation. Repair: guard non-finite/negative inputs and verify on green CI.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless pure function with no module cache or `WeakMap`, releasing call-local `overrides` map on return.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | No N vs 2N triangle-count allocation guard proves zero `faces`/`stacks` allocations on uniform cuts vs overridden cuts on green CI. Instancing and GPU | inapplicable | CPU triangle thickness pass. Owner: Geometry implementation. Repair: add N vs 2N allocation/work guard and confirm on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless measurement returning packed `Float64Array` tables with no module cache or `WeakMap`; unaffected by appearance edits that leave `fabric.thickness` and `plies` unchanged, and recomputed when cut topology or panel thickness changes. Unverified on green CI. Owner: Geometry implementation. Repair: verify under green CI.
   *
   * - satisfied: false
   */
  export function measureThickness(
    topology: Pick<IAutoMovieGarmentTopology, "panels" | "indices" | "plies">,
    pattern: IAutoMovieGarmentPattern,
    base: number,
  ): IAutoMovieGarmentSolver.IThickness & { readonly maximum: number; readonly stacks?: Float64Array } {
    return measureGarmentThickness(topology, pattern, base);
  }

  /**
   * Held particles, the hold of each and their flat distance in metres below its opening.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/garment-cut/heldGarmentParticles.ts` computes held rim particles and flat band distances for any garment cut and topology without subject-specific rules. Unverified on green CI (run 52459461403 red overall). Owner: Geometry implementation. Repair: fix brute-force band scan and scaling gaps below, then verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/garment-cut/heldGarmentParticles.ts`. Tests: `src/internal/garment-cut/heldGarmentParticles.test.ts` (calls `AutoMovieGeometryGarment.heldParticles`).
   * - Demand, early exits, staging | used | Skips band distance computation when `hold.depth === undefined` and skips panels with zero matching opening runs.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single synchronous particle-classification pass.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Exact closed-form 2D point-to-segment projection (`segmentShare`, `hypotBinary64`); no simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | Brute-force `O(holds * panels * flatParticles * rimEdges)` scan: for each hold with `depth` and each panel, iterates EVERY entry in `topology.flat` (even particles belonging to other panels) and tests EVERY segment in `runs` with zero 2D AABB pruning or panel-partitioned particle lists, while allocating intermediate edge arrays via `.flatMap(...).slice(1).map(...)`. Counterexample: doubling panel count and flat particles grows work quadratically (`O(P * V * E)`) instead of visiting only particles inside the opening's `depth`-expanded 2D box. Preserves first-encounter particle order via `Map`. Owner: Geometry implementation. Repair: bucket particle indices by panel once and prune distant particles with the `depth`-expanded 2D run AABB before per-segment projection; add N vs 2N work-count guard.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | `measureOff` computes unscaled `x * along.x + y * along.y` and `along.x * along.x + along.y * along.y` (`heldGarmentParticles.ts:71-74`), which overflows to `Infinity` (yielding `NaN` in `segmentShare`) for coordinates near `1e200` and underflows to `0` near `1e-200`. Recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, approximation fits | inapplicable | Closed-form segment distance. Owner: Geometry implementation. Repair: delegate to scale-safe `preparePointSegmentDistance` / power-of-two rescaling and test extreme scales.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless pure function with no module cache or `WeakMap`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | No N vs 2N particle/segment distance-evaluation work-count guard exists. Instancing and GPU | inapplicable | CPU garment cut query. Owner: Geometry implementation. Repair: add N vs 2N work-count guard against unpruned scan.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless query with no retained index across calls and no module cache or `WeakMap`; unaffected by appearance or mass edits and recomputed when cut holds or flat topology change. Unverified on green CI. Owner: Geometry implementation. Repair: verify after pruning repair on green CI.
   *
   * - satisfied: false
   */
  export function heldParticles(
    cut: Pick<IAutoMovieGarmentCut, "holds" | "pattern">,
    topology: IAutoMovieGarmentTopology,
  ): readonly {
    readonly particle: number;
    readonly below: number;
    readonly hold: IAutoMovieGarmentCut.IHold;
  }[] {
    return heldGarmentParticles(cut, topology);
  }

  /**
   * Register the cut once per database and return its request-scoped call.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/garment-cut/installCut.ts` registers deterministic flat garment drafting and sewing in the caller's `IAutoMovieCompilerRegistry` without subject-specific rules. No direct public `AutoMovieGeometryGarment.install` test exists in `packages/geometry`, and engine CI run 52459461403 was red overall. Owner: Geometry implementation. Repair: add public installer test and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/garment-cut/installCut.ts` -> `cutGarment`, `sewPanels`, `draftPanel`. Tests: internal `garment-cut` tests only; no direct public `AutoMovieGeometryGarment.install` unit test in `packages/geometry`.
   * - Demand, early exits, staging, shared results and proofs | unresolved | Compiler registry caches cut outputs per session key, but open `draftPanel` / `cutStation` repeated segment-length subtraction work is documented in `.wiki/handover/7783/geometry-edit-reuse-7784.md` without resolved work-count guards on `install`. Owner: Geometry implementation. Repair: optimize `draftPanel` dart-run grouping and add public work-count guards.
   * - Independent groups, cancellation and backpressure | inapplicable | Single registered compilation service under compiler scheduling.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Deterministic 2D pattern drafting, seam arc-length matching, and triangulation without simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order, simplify, approximation, final errors | unresolved | Inherits open `draftPanel` dart measurement and `cutStation` knot-rounding analysis (`geometry-edit-reuse-7784.md`), and no public `install` test verifies counts or bounds. Owner: Geometry implementation. Repair: add public tests and close `draftPanel` work/rounding controls.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stores results exclusively through caller-provided `IAutoMovieCompilerRegistry` with no module cache or `WeakMap`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | Missing public cold-vs-repeat reuse and local-edit invalidation counts through `AutoMovieGeometryGarment.install`. Instancing and GPU | inapplicable | CPU garment cut compiler. Owner: Geometry implementation. Repair: add public reuse/invalidation work-count guards.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Delegates cross-request retention to the caller's `IAutoMovieCompilerRegistry` with zero module cache or `WeakMap`; lacks public proof that appearance-only edits avoid re-cutting/re-sewing and that geometry/mass edits selectively rebuild and match fresh results on revert. Owner: Geometry implementation. Repair: add public edit/revert tests on `AutoMovieGeometryGarment.install`.
   *
   * - satisfied: false
   */
  export function install(
    registry: IAutoMovieCompilerRegistry,
  ): ReturnType<typeof installCut> {
    return installCut(registry);
  }

  /**
   * Sew a cut garment again with fewer particles, for a solve that shows the
   * unchanged garment. Refuse a spacing that is no coarser or loses an opening.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/garment-cut/coarsenGarment.ts` builds a coarser control mesh and bidirectional particle-transfer maps (`shown`, `taken`) for any sewn `IAutoMovieGarmentCut` without subject-specific rules. No direct public `AutoMovieGeometryGarment.coarsen` test exists in `packages/geometry`, and engine CI run 52459461403 was red overall. Owner: Geometry implementation. Repair: add public tests and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/garment-cut/coarsenGarment.ts` -> `sewPanels`, `cutPlace`, `placeGarmentParticles`. Tests: internal tests only; no direct public `AutoMovieGeometryGarment.coarsen` test.
   * - Demand, early exits, staging | unresolved | Refuses `cut.topology === null` early, but runs full `sewPanels` and `cutPlace` for all sites BEFORE checking whether the coarse mesh has fewer particles (`topology.masses.length >= full.masses.length`) or preserves openings (lines 41-59); if `spacing` is invalid/too small, `cutPlace` work is discarded. Owner: Geometry implementation. Repair: check particle count and opening preservation before running `cutPlace` on all sites.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single synchronous garment coarsening build.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Deterministic remeshing and barycentric particle placement without cloth simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | Reuses drafted panel curves and deterministic code-unit rim ordering, but no public test bounds `placeGarmentParticles` search visits at N vs 2N triangles. Owner: Geometry implementation. Repair: verify `placeGarmentParticles` spatial pruning and add N vs 2N work-count guards.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Verifies opening preservation (`particles.length >= 3` and matching rim names), but no public test checks coarse-to-fine transfer surface residual against the 0.5% spatial error bound or tests extreme/degenerate spacings. Owner: Geometry implementation. Repair: add public coarsening boundary and transfer residual tests.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless pure function with no module cache or `WeakMap`, returning reusable `shown`/`taken` maps.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | No public work-count guard measures rejected-spacing early exits or N vs 2N transfer-map build work. Instancing and GPU | inapplicable | CPU garment coarsening. Owner: Geometry implementation. Repair: add public work-count guards.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless builder returning caller-owned coarse topology and transfer maps (`shown`, `taken`) with zero module cache or `WeakMap`; unaffected by appearance edits and recomputed when cut geometry or spacing changes. Missing public tests and green CI confirmation. Owner: Geometry implementation. Repair: add public export tests and verify on green CI.
   *
   * - satisfied: false
   */
  export function coarsen(
    cut: IAutoMovieGarmentCut,
    spacing: number,
  ): IAutoMovieResult<IAutoMovieGarmentControl, IAutoMovieGeometryError, null> {
    return coarsenGarment(cut, spacing);
  }

  /**
   * Prepare the cloths of one wearer for a picture. Their faces are divided `levels` times
   * along the curve of the cloth, and their free edges are as thick as their finish states.
   * Cloths worn over each other must be prepared together, or their curves may cross.
   * Contacts, strains and coverage stay those of the solved cloth.
   *
   * @param layers The cloths, each with the metres of its thickness.
   * @param tolerance Metres by which the flat faces of an edge may miss its round, and by
   *   which two cloths may miss their distance.
   * @returns The faces and flat coordinates in metres of each surface, and a function that
   *   takes the solved particles of each cloth, three coordinates each, and returns the
   *   positions of the vertices of each surface. `shade` returns the unit normals at those
   *   positions, one for all copies of a sewn point. Each surface can replace the cut's
   *   topology in `placeSolids`. Its sites follow the divided faces and rims. Its point
   *   numbers start with the solved particles and add only drawing points after them.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/garment-finish/finishGarments.ts` prepares static display subdivision, inter-layer clearance separation, and free-edge lips for any layered garment topology without subject-specific rules or cloth dynamics simulation. Unverified on green CI (run 52459461403 red overall). Owner: Geometry implementation. Repair: resolve open symmetry/cost controls below and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/garment-finish/finishGarments.ts` -> `prepareGarmentDrawing`, `prepareGarmentLips`, `partGarmentDrawings`, `normalsOf`. Tests: `src/internal/garment-finish/finishGarments.test.ts` (calls `AutoMovieGeometryGarment.prepareFinish`).
   * - Demand, early exits, staging | used | Skips `partGarmentDrawings` entirely when `levels === 0` (`surface.count <= solved`); precomputes subdivision stencils, lip rings, and welded `seams` groups once during preparation so repeated `place`/`shade` calls do not rebuild topology.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Coupled multi-layer finish preparation per wearer.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Analytic Loop/curved subdivision stencils, circular lip geometry, and static clearance parting without time simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | `place` and `shade` allocate fresh `Float64Array[]` and `number[][]` buffers per pose with no scratch/target buffer reuse option; `seams` construction scans every lip vertex via `Map`. Open `NM33` drawing-finish repeated-work row in `.wiki/handover/7783/geometry-physics-render.md` remains unchecked. Owner: Geometry implementation. Repair: audit `NM33` repeated work across `place`/`shade` and count allocations at N vs 2N frames.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | `.wiki/handover/7783/geometry-edit-reuse-7784.md` notes `finishGarments.test.ts:295` tests thicker stack only at endpoint `b` and lacks reversed free-edge symmetry verification for `prepareGarmentLips`; also lacks independent clearance-tolerance verification just below, at, and above `tolerance` on green CI. Owner: Geometry implementation. Repair: add reversed free-edge symmetry and tolerance-boundary checks in `finishGarments.test.ts`.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Prepares `drawings`, `lips`, `part`, and `seams` once per handle with zero module cache or `WeakMap`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | No N vs 2N pose-call work-count guard proves zero topology rebuilds across repeated `place`/`shade` calls or bounds per-pose allocations and `partGarmentDrawings` visits. Instancing and GPU | inapplicable | CPU surface finish evaluation. Owner: Geometry implementation. Repair: add N vs 2N work-count and zero-rebuild guards.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Prepares subdivision drawings, free-edge lips, layer parting, and welded seam tables once per handle with no global cache; survives per-frame solved particle motion and appearance-only edits, requiring fresh preparation only when topology, `thickness`, `levels`, or `tolerance` change. Lacks explicit zero-rebuild count guard and green CI verification. Owner: Geometry implementation. Repair: add repeated-frame work-count proof and verify on green CI.
   *
   * - satisfied: false
   */
  export function prepareFinish(
    layers: readonly { readonly topology: IAutoMovieGarmentTopology; readonly thickness: number }[],
    { levels, tolerance }: { levels: number; tolerance: number },
  ): ReturnType<typeof finishGarments> {
    return finishGarments(layers, levels, tolerance);
  }

  /**
   * Pick the active place of a site for the closures that are shut. Where a face site
   * lists stops along closures, the last shut one takes the place of its base place.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/garment-cut/resolveGarmentSite.ts` selects the active face-site placement for any closure state without subject-specific rules. Unverified on green CI (run 52459461403 red overall). Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/garment-cut/resolveGarmentSite.ts`. Tests: `src/internal/garment-cut/readGarmentSite.test.ts` (calls `AutoMovieGeometryGarment.resolveSite`).
   * - Demand, early exits | used | Returns `site` unchanged immediately when `site.type !== "face"`, `!site.stops?.length`, or `!fastened?.length`; scans `stops` backward and returns on the first shut closure.
   * - Staging, independent groups, shared results and proofs, cancellation, declared motion, closed forms, solving, simulation, simplify, approximation, final errors, instancing, GPU | inapplicable | Pure discrete lookup over `site.stops`.
   * - Copy avoidance, reuse | unresolved | Allocates `new Set(fastened)` on every call even when `fastened.length === 1` (single-element direct equality check avoids allocation) and when `placeGarmentSolids` calls `readGarmentSite` in a loop with the same `fastened` array. Stateless with no global cache. Owner: Geometry implementation. Repair: fast-path `fastened.length === 1` without `Set` allocation and reuse one `ReadonlySet` across `placeGarmentSolids` loops.
   * - Count | unresolved | No work-count/allocation guard at N vs 2N stops on green CI. Owner: Geometry implementation. Repair: verify under green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless pure site selector with no prepared query and no module cache or `WeakMap`; returns `site` reference unchanged when no stop triggers and survives unrelated appearance or mass edits. Unverified on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  export function resolveSite(
    site: IAutoMovieGarmentTopology.ISite,
    fastened?: readonly string[],
  ): IAutoMovieGarmentTopology.ISite {
    return resolveGarmentSite(site, fastened);
  }

  /**
   * Read a named site's frame from the cloth's particles, in their space, with
   * the axes that `IAutoMovieGarmentSite` states. Only the site's own particles
   * are read. Returns `null` while its face or mouth is folded to nothing.
   *
   * @param fastened Ids of closures that are shut, moving any site that lists stops for them.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/garment-cut/readGarmentSite.ts` reads a rigid site frame from a garment face or mouth's own particles via callback `at` without reading unrelated particles or subject-specific rules. Unverified on green CI (run 52459461403 red overall). Owner: Geometry implementation. Repair: fix unscaled cross-product overflow/underflow below and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/garment-cut/readGarmentSite.ts` -> `resolveGarmentSite`, `quaternionFromBasis`. Tests: `src/internal/garment-cut/readGarmentSite.test.ts` (calls `AutoMovieGeometryGarment.readSite`).
   * - Demand, early exits | used | Calls `at` strictly for `active.particles` (and `active.beside` on mouth sites) and returns `null` immediately when folded/degenerate.
   * - Staging, independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single-site frame evaluation.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Closed-form triangle barycentric frame / closed-rim vector-area frame (`quaternionFromBasis`) with no simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | used | Single pass over the site's own 3 face vertices or rim loop vertices in declared order.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | `unit(V.cross(u, v))` (line 36) and mouth `V.cross(from - start, to - start)` (line 76) compute unscaled cross products before normalizing. Counterexample: a valid non-degenerate triangle or mouth scaled by `1e160` overflows `cross(u, v)` to `Infinity` (`unit` returns `null` or `NaN`), and scaled by `1e-160` underflows `cross(u, v)` to `(0, 0, 0)` (returning `null` as if folded!). Also `V.length(vector)` / `V.scale(vector, 1 / size)` has open extreme-scale issues (`G8`). Owner: Geometry implementation. Repair: normalize/rescale edge vectors before cross products and add extreme-scale controls.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless pure function with no module cache or `WeakMap`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | Existing test checks only-own-particle reads, but lacks N vs 2N rim-vertex and extreme-scale controls on green CI. Instancing and GPU | inapplicable | CPU frame read. Owner: Geometry implementation. Repair: add extreme-scale and N vs 2N rim-vertex controls.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless particle-frame reader with no prepared query and no module cache or `WeakMap`; unaffected by appearance or mass edits and reads fresh particle coordinates on each call. Unverified on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  export function readSite(
    site: IAutoMovieGarmentTopology.ISite,
    at: (particle: number) => IAutoMovieVector3,
    fastened?: readonly string[],
  ): IAutoMovieRigidTransform | null {
    return readGarmentSite(site, at, fastened);
  }

  /**
   * Compute normalized chord-length barycentric weights around a closed 3D polygonal rim,
   * assigning each vertex half of its two incident chord lengths divided by total perimeter.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/garment-cut/rimWeights.ts` computes closed-loop chord-length weights for any 3D polygon without subject-specific rules. Unverified on green CI (run 52459461403 red overall). Owner: Geometry implementation. Repair: fix perimeter overflow below and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/garment-cut/rimWeights.ts`. Tests: `src/internal/garment-cut/rimWeights.test.ts` (calls `AutoMovieGeometryGarment.rimWeights`).
   * - Demand, early exits, staging | used | Empty `points` returns `[]` immediately; zero perimeter returns uniform `1 / count` weights.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single-loop O(N) weight computation.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Exact closed-form chord-length formula `(c_i + c_{i-1}) / (2 * L)`.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | used | Two linear passes in declared rim order; allocates `chords` and result array (minimal for non-mutating output).
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | `length` sum and `2 * length` (`rimWeights.ts:19-26`) are unscaled binary64 sums/products. Counterexample: a square rim with side length `1e308` has finite chords `1e308`, but `length` overflows to `Infinity`, causing every returned weight to become `0` instead of `0.25` (violating partition of unity `sum(w) = 1`). Similarly `chord + chords[prev]` overflows before division when chords exceed `MAX_VALUE / 2`. Owner: Geometry implementation. Repair: rescale by a power of two before summing chords and dividing by `2 * length`, and test `1e308` / `1e-308` rims.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless pure function with no module cache or `WeakMap`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | No N vs 2N vertex-read work-count guard exists on green CI. Instancing and GPU | inapplicable | CPU weight formula. Owner: Geometry implementation. Repair: add extreme-scale and N vs 2N tests.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless pure function retaining no prepared query and no module cache or `WeakMap`; invariant to appearance and mass edits and recomputes only when rim coordinates change. Unverified on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  export function rimWeights(
    points: readonly IAutoMovieVector3[],
  ): readonly number[] {
    return computeRimWeights(points);
  }

  /**
   * Name the part of a dressing's model that draws a layer, or one form of a solid on it.
   *
   * @param solid Id of the solid. Absent: the cloth of the layer.
   * @param form Which of the solid's forms, by its place in the cut.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/garment-cut/nameGarmentPart.ts` formats deterministic part identifiers for any garment layer and solid without subject-specific rules. No direct public `AutoMovieGeometryGarment.namePart` test exists in `packages/geometry`, and engine CI run 52459461403 was red overall. Owner: Geometry implementation. Repair: cover via public consumer test on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/garment-cut/nameGarmentPart.ts`. Tests: exercised indirectly through `placeGarmentSolids.test.ts`; no direct public `AutoMovieGeometryGarment.namePart` test.
   * - Demand, early exits, closed forms, copy avoidance, reuse | used | O(1) string formatting with zero mutable state.
   * - Staging, independent groups, cancellation, solving, simulation, representation, simplify, approximation, final errors, count, instancing, GPU | inapplicable | Trivial identifier formatter; unverified on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless string formatter with no prepared query and no global cache. Unverified on green CI. Owner: Geometry implementation. Repair: verify through public consumer on green CI.
   *
   * - satisfied: false
   */
  export function namePart(
    layer: string,
    solid?: string,
    form?: number,
  ): string {
    return nameGarmentPart(layer, solid, form);
  }

  /**
   * Put the solids of a cut garment on its cloth, as parts of a model with their materials. A
   * solid whose site is folded to nothing is left out. `carriers` is, for each part, the point of
   * the cloth that carries it.
   *
   * @param positions Where each draw vertex of the cloth lies, as `XYZ` triples.
   * @param fastened Ids of closures that are shut, moving any solid whose site lists stops for them.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/garment-cut/placeGarmentSolids.ts` places attached solids onto any posed garment topology using site frames without subject-specific rules. Unverified on green CI (run 52459461403 red overall). Owner: Geometry implementation. Repair: fix O(S*T) site lookup and full-particle scan below, then verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/garment-cut/placeGarmentSolids.ts` -> `readGarmentSite`, `compose`, `nameGarmentPart`. Tests: `src/internal/garment-cut/placeGarmentSolids.test.ts` (calls `AutoMovieGeometryGarment.placeSolids`).
   * - Demand, early exits, staging | used | Returns empty arrays immediately when `!solids?.length || !topology?.sites`.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single-frame solid placement pass.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Closed-form rigid transform composition from site frames; no simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | Three concrete costs in `placeGarmentSolids.ts`: (1) line 40 scans `topology.sites.find((one) => one.id === host)` linearly per solid (`O(solids * sites)`) instead of indexing sites in a `Map` once; (2) lines 36-38 populate a `rows` array over ALL `topology.particles` on every pose call even when `solids` only touches a few site particles; (3) `readGarmentSite` rebuilds `new Set(fastened)` inside `resolveGarmentSite` for every solid on every pose. Preserves solid and form declaration order. Owner: Geometry implementation. Repair: index sites once (or expose a prepared placer capturing site-to-row indices), pre-convert `fastened` to a `Set` once per call, and add N vs 2N work-count guards.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Inherits `readGarmentSite` extreme-scale unscaled cross-product gap (`readSite`). Recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, approximation fits | inapplicable | Direct rigid transform composition. Owner: Geometry implementation. Repair: fix `readGarmentSite` scaling and verify composed frames.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | unresolved | Stateless with no global cache, but rebuilds the `rows` particle-to-vertex table on every posed frame with no prepared placer for multi-frame garment playback. Owner: Geometry implementation. Repair: evaluate a prepared solid placer reusing `rows` and site lookups across frames.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | No N vs 2N solid/site lookup or per-frame particle-table count guard exists. Instancing and GPU | inapplicable | CPU attachment placement. Owner: Geometry implementation. Repair: add N vs 2N work-count guards.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless per-frame placement function with no prepared query across frames and no module cache or `WeakMap`; rebuilds `rows` over all `topology.particles` and linearly searches `topology.sites` on every call. Owner: Geometry implementation. Repair: index sites/rows once per topology or prepare a reusable solid placer and verify zero rebuilds across frames.
   *
   * - satisfied: false
   */
  export function placeSolids(
    layer: string,
    cut: Pick<IAutoMovieGarmentCut, "solids"> & {
      readonly topology: Pick<IAutoMovieGarmentTopology, "particles" | "sites"> | null;
    },
    positions: ArrayLike<number>,
    fastened?: readonly string[],
  ): ReturnType<typeof placeGarmentSolids> {
    return placeGarmentSolids(layer, cut, positions, fastened);
  }
}
