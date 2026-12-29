import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMesh,
  IAutoMovieModelReader,
  IAutoMoviePartPose,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Prepared pure-geometry pose and inertia reader over one compiled part-model.
 *
 * Evaluates requested public ports and controls at supplied coordinates without
 * rebuilding the hierarchy or visiting unrelated kinematic branches.
 */
export interface IAutoMovieGeometryPartPoseReader {
  /**
   * Evaluate requested public ports and controls at the supplied absolute control values.
   *
   * Rejects unknown, unrequested, non-writable or conflicting control writes, and reports
   * range findings while returning the evaluated pose.
   *
   * @param from The values from which the model moves here. A latch that is shut at both
   *   keeps its coordinate where it is there, and another value is told. Absent, the pose
   *   stands alone and every latch holds what it finds.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Method of `IAutoMovieGeometryPartPoseReader` implemented in `src/internal/part-model/preparePartReader.ts` evaluating requested ports and controls for any compiled part-model without subject-specific rules or mass reads. Unverified at HEAD (`a1d017bdfc6` modified `preparePartReader.ts` after red engine CI run 52459461403). Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/part-model/preparePartReader.ts` (`pose`). Tests: `src/internal/part-model/preparePartReader.test.ts`, `assemblePartModel.test.ts`.
   * - Demand, early exits, staging, independent groups, active traversal | used | Evaluates only ancestor links of `requestedPorts` and active coupling laws returned by `collectActiveLaws`, skipping unrelated branches, solids, webs, and mass.
   * - Shared results and proofs, reuse | used | Reuses `poseTargets`, `jointById`, `restCoords`, and lazily prepared `compiledLaws` on the reader instance with no global cache.
   * - Cancellation, declared motion, closed forms, solving, simulation, representation, simplify, approximation, final errors | unresolved | Closed-form forward kinematics with latch/coupling resolution; HEAD (`a1d017bdfc6`) `#8814` scaled pose evaluation is unverified on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   * - Count | unresolved | Lacks repeated-pose allocation and N vs 2N unrelated-branch zero-visit count guards on green CI. Instancing and GPU | inapplicable | CPU pose query. Owner: Geometry implementation. Repair: add N vs 2N unrelated-branch guard and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Reuses reader-local target sets and lazily compiled laws across repeated `pose` calls with zero rebuild and no global cache; survives appearance and mass edits and invalidates when rebuilt for geometry/rig edits. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  pose(
    values: Readonly<Record<string, number>>,
    from?: Readonly<Record<string, number>>,
  ): IAutoMovieResult<
    IAutoMoviePartPose,
    IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
    IAutoMoviePartPose | null
  >;

  /**
   * Evaluate the model-space transform of one internal link at the supplied control values.
   *
   * Returns `null` when `link` is unknown.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Method of `IAutoMovieGeometryPartPoseReader` implemented in `src/internal/part-model/preparePartReader.ts` evaluating one link's model-space transform without subject-specific rules or mass reads. Unverified at HEAD (`a1d017bdfc6` modified `preparePartReader.ts` after red CI run 52459461403). Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/part-model/preparePartReader.ts` (`linkFrame` -> `linkFrameResult`). Tests: `src/internal/part-model/preparePartReader.test.ts`.
   * - Demand, early exits, active traversal, closed forms, reuse | used | Walks only ancestors of `link` to `rootLink` using reader-local `compiledLaws` and returns `null` immediately for unknown link ids.
   * - Staging, independent groups, cancellation, solving, simulation, representation, simplify, approximation, final errors, instancing, GPU | inapplicable | Single-chain forward kinematics delegating to `linkFrameResult`; unverified after `#8814` scaling (`a1d017bdfc6`).
   * - Count | unresolved | No N vs 2N sibling-link zero-visit guard on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Reuses prepared reader law tables across repeated `linkFrame` calls with zero global cache; survives appearance and mass edits. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  linkFrame(
    link: string,
    values: Readonly<Record<string, number>>,
  ): IAutoMovieTransform | null;

  /**
   * Evaluate the model-space transform of one internal link alongside any coordinate findings.
   *
   * Returns `value: null` with a reference finding when `link` is unknown.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Method of `IAutoMovieGeometryPartPoseReader` implemented in `src/internal/part-model/preparePartReader.ts` returning one link's transform alongside ordered coordinate findings without subject-specific rules or mass reads. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/part-model/preparePartReader.ts` (`linkFrameResult`). Tests: `src/internal/part-model/preparePartReader.test.ts`.
   * - Demand, early exits, active traversal, closed forms, reuse | used | Walks only `link`'s ancestor chain and active laws with zero global cache, returning a reference finding for unknown links.
   * - Staging, independent groups, cancellation, solving, simulation, representation, simplify, approximation, final errors, instancing, GPU | unresolved | Unverified on green CI after `#8814` scaling (`a1d017bdfc6`). Owner: Geometry implementation. Repair: verify on green CI.
   * - Count | unresolved | No N vs 2N unrelated-branch count guard on green CI. Owner: Geometry implementation. Repair: add N vs 2N guard and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Reuses reader-prepared law tables across calls with zero global cache; survives appearance and mass edits. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  linkFrameResult(
    link: string,
    values: Readonly<Record<string, number>>,
  ): IAutoMovieResult<
    IAutoMovieTransform,
    IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
    IAutoMovieTransform | null
  >;

  /**
   * Evaluate all physical collision shapes transformed to the supplied control values.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Method of `IAutoMovieGeometryPartPoseReader` implemented in `src/internal/part-model/preparePartReader.ts` posing compiled collision solids for any part-model without subject-specific rules or mass reads. Unverified at HEAD (`a1d017bdfc6` modified `preparePartReader.ts` for `#8814` scaling after red CI run 52459461403). Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/part-model/preparePartReader.ts` (`solids`). Tests: `src/internal/part-model/preparePartReader.test.ts`, `resolvePartSpace.test.ts`.
   * - Demand, early exits, staging | unresolved | Evaluates and transforms every compiled solid in the model on every call (including fixed root-link solids whose world transforms never change across control values). Owner: Geometry implementation. Repair: reuse unchanged rest-pose fixed solids across `solids(values)` calls or allow callers like `preparePartOpeningPassage` to separate fixed vs moving solids.
   * - Independent groups, shared results and proofs, cancellation, declared motion, closed forms, solving, simulation, representation, simplify, approximation, final errors | unresolved | Closed-form rigid solid placement; `#8814` scaled solid posing (`a1d017bdfc6`) has no green CI confirmation yet. Owner: Geometry implementation. Repair: verify on green CI.
   * - Reuse and count | unresolved | Reuses compiled shapes and lazy changing-rig-form evaluators without global cache, but lacks N vs 2N fixed-vs-moving solid work-count guards on green CI. Instancing and GPU | inapplicable | CPU collision-solid posing. Owner: Geometry implementation. Repair: add N vs 2N solid-pose work-count guards.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Reuses compiled collision shapes and reader-local law/rig-form evaluators across calls with no global cache; survives appearance and mass edits. Fixed-link solids are still re-emitted per `solids(values)` call and `#8814` HEAD is unverified on green CI. Owner: Geometry implementation. Repair: reuse static root solids and verify on green CI.
   *
   * - satisfied: false
   */
  solids(
    values: Readonly<Record<string, number>>,
  ): IAutoMovieResult<
    readonly IAutoMoviePhysicalShape[],
    IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
    readonly IAutoMoviePhysicalShape[] | null
  >;

  /**
   * Evaluate all compiled drawn-only webs at the supplied control values, updating only
   * strips whose anchor links changed transform since the previous call.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Method of `IAutoMovieGeometryPartPoseReader` implemented in `src/internal/part-model/preparePartReader.ts` -> `preparePartWebMesh.ts` posing compiled drawn-only webs for any part-model without subject-specific rules or mass reads. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/part-model/preparePartReader.ts` (`webs`), `src/internal/part-model/preparePartWebMesh.ts`. Tests: `src/internal/part-model/preparePartReader.test.ts`.
   * - Demand, early exits, staging, active traversal | used | Prepares web evaluators lazily on first `webs` demand (zero setup when unused) and updates only strips whose anchor links changed transform since the prior call (`onStripUpdate`).
   * - Independent groups, shared results and proofs, cancellation, declared motion, closed forms, solving, simulation, representation, simplify, approximation, final errors | unresolved | Closed-form rigid anchor mapping in binary64; HEAD (`a1d017bdfc6`) has no green full engine CI run and no extreme-scale web test. Owner: Geometry implementation. Repair: verify on green CI.
   * - Reuse and count | unresolved | Reader-local strip cache has zero global cache and skips unchanged strips, but lacks green CI confirmation and retained-byte accounting. Instancing and GPU | inapplicable | CPU web mesh update. Owner: Geometry implementation. Repair: confirm on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Lazily prepares web strip tables once per reader and updates only dirty strips across calls with no module cache or `WeakMap`; survives mass edits and requires fresh reader after geometry/anchor edits. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  webs(
    values: Readonly<Record<string, number>>,
    onStripUpdate?: (webId: string, strip: number) => void,
  ): IAutoMovieResult<
    Readonly<Record<string, IAutoMovieMesh>>,
    IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
    Readonly<Record<string, IAutoMovieMesh>> | null
  >;

  /**
   * Compute total mass, center of mass and rotational inertia about the axis of one
   * named public joint control, summing the driven link and its moving descendants once.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Method of `IAutoMovieGeometryPartPoseReader` implemented in `src/internal/part-model/preparePartReader.ts` aggregating driven-subtree mass, center of mass, and axis inertia for any compiled joint control without subject-specific rules. Unverified at HEAD (`a1d017bdfc6` modified `preparePartReader.ts` after red engine CI run 52459461403). Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/part-model/preparePartReader.ts` (`driveInertia`). Tests: `src/internal/part-model/preparePartReader.test.ts` (`1153dad66ec` tested 8/16 fixed and moving hinge/slide rows, density edit/revert, and full publication parity).
   * - Demand, early exits, staging, shared results and proofs | used | Indexes deferred local mass rows once on first inertia demand, transforms centers only for the requested driven subtree, reads principal rotations only for hinges (not slides), and retains one result per demanded control (`4/8` -> `1/1` traversals).
   * - Independent groups, cancellation and backpressure | inapplicable | Single-joint rest-inertia query.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Exact closed-form parallel-axis theorem (`preparePhysicalInertiaTensor`) with no simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | used | Walks only the driven link's descendant subtree in publication order and rejects infinite principal inertia before rotation.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Exact binary64 inertia aggregation; HEAD (`a1d017bdfc6` `#8814` mass/inertia scale interaction) has not passed a green full engine CI run yet. Owner: Geometry implementation. Repair: verify scaled `driveInertia` (`s^3` mass, `s^5` inertia) on green CI.
   * - Reuse and count | unresolved | `preparePartReader.test.ts` proves 8/16 counts on `1153dad66ec`, but HEAD (`a1d017bdfc6`) lacks a passing full engine CI run. Instancing and GPU | inapplicable | CPU inertia sum. Owner: Geometry implementation. Repair: confirm full suite on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Caches computed `IDriveLoad` per demanded control on the caller-owned reader handle with zero module cache or `WeakMap`, surviving appearance edits completely and invalidating when a fresh `compiled` and reader are created after geometry or mass edits. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  driveInertia(
    control: string,
  ): IAutoMovieResult<
    IAutoMovieGeometryPartPoseReader.IDriveLoad,
    IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
    null
  >;
}

export namespace IAutoMovieGeometryPartPoseReader {
  /** Aggregated inertial load carried by one joint drive at rest. */
  export interface IDriveLoad {
    /** Total carried mass in kilograms. */
    readonly mass: number;

    /** Combined center of mass of the driven subtree in model rest coordinates. */
    readonly centerOfMass: IAutoMovieVector3;

    /** Moment of inertia in kg*m^2 about the drive axis (hinge) or mass in kg (slide). */
    readonly axisInertia: number;
  }
}
