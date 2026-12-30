# src/services/AutoMovieKinematicsRigMaking.ts#AutoMovieKinematicsRigMaking.drawn

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Measures how far each link's drawn surface extends outside its rig solids (metres, excluding loose parts) via `src/internal/rig-making/modelDrawn.ts` and `attachedParts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates model tree construction and rigid/skinned surface clearance measurement to `@automovie/geometry` (`AutoMovieGeometryRigReadingOperations.modelTree`, `AutoMovieGeometrySurfaceClearanceOperations.measureDrawnClearance`). Directly verified via `AutoMovieKinematicsRigMaking.drawn` across unrelated single-root and articulated two-link rigs, loose-part exclusion, empty-root zero, solidless-link omission, and edit/restore parity in `src/services/AutoMovieKinematicsRigMakingControls.test.ts` (previously passed `85/85` and `4/4`) and `src/internal/rig-making/modelDrawn.test.ts:34` (previously passed `87/87`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Filters out loose parts via `attachedParts(scene.parts, rig.loose ?? [])` before invoking geometry clearance measurement, and omits links with drawn parts but no solids (`AutoMovieKinematicsRigMakingControls.test.ts`, previously passed `85/85` and `4/4`).
- Direct calculation: reviewed and applied. Delegates directly to `@automovie/geometry`'s static rest-pose clearance measurement with zero pose solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `drawn`.
- Decomposition: reviewed and applied. Reuses `modelTree` and `linkParts` to partition parts by link before `@automovie/geometry` evaluates each link independently.
- Bounds: reviewed and not applicable. Exact static surface clearance measurement at rest pose.
- Simplification: reviewed and applied. `src/internal/rig-making/modelDrawn.ts` now populates `placedPartIds` directly in plain loops instead of nested spread/flat allocations (`AutoMovieKinematicsRigMakingControls.test.ts` previously passed 3/3 `85/85` and `4/4`). Note: `drawn` is invoked independently only when a caller requests drawn clearance (`AutoMovieKinematicsRigMaking.drawn` has zero back-to-back paired callers inside Kinematics).
- Approximation: reviewed and not applicable. Exact geometry clearance delegated to `@automovie/geometry`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Delegates surface clearance to `@automovie/geometry` with no global caches or `WeakMap`, requiring zero playback solves (`AutoMovieKinematicsRigMakingControls.test.ts` and `modelDrawn.test.ts:34` previously passed `4/4` and `87/87`). Passing prebuilt `modelTree`/`linkParts` from `model` into `drawn` was reviewed and rejected because monorepo callers (`packages/compiler/src/internal/rig-reading/readModelDrawn.ts:68` and `packages/compiler/src/internal/session/part-model/createPartModelDrawnReader.ts:46`) invoke `drawn` lazily in a separate demand-gated Compiler pass only when drawn-surface clearance is needed, never paired synchronously with `model`.

- satisfied: true

# src/services/AutoMovieKinematicsRigMaking.ts#AutoMovieKinematicsRigMaking.dressing

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Builds an unadmitted `IMade` rig for a multi-layer garment dressing (one loose sheet per sewn layer in innermost-first order, carrying garment sites and attached solids) via `src/internal/rig-making/dressingRig.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates garment sheet construction and empty root inertia to `@automovie/physics` (`AutoMoviePhysicsGarmentSheet.write`, `AutoMoviePhysicsLinkInertia.combine`) and part naming to `@automovie/geometry` (`AutoMovieGeometryGarment.namePart`). Previously checked in `src/services/AutoMovieKinematicsRigMaking.test.ts` (empty dressing, colliding multi-layer sheet names `["root#loose", "root#loose#loose", "outer"]`, inner `over` lining order, unsewn layer skipping, fastened-closure warnings, folded-site warnings, and edit/restore parity; previously passed `4/4`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Skips unsewn layers (`topology === null`) with a `missing` finding while continuing to build remaining layers, and omits `loose`, `ties`, and `carries` fields when empty (`AutoMovieKinematicsRigMaking.test.ts`, previously passed `4/4`).
- Direct calculation: reviewed and applied. Assembles sheet topology, sewn point indices, sites, solids, and materials directly without solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `dressing`.
- Decomposition: reviewed and applied. Processes each garment layer sequentially in innermost-first order, delegating physics sheet creation to `@automovie/physics`.
- Bounds: reviewed and not applicable. Exact discrete mesh/site assembly.
- Simplification: reviewed and applied. `src/internal/rig-making/dressingRig.ts` maintains a mutable `taken` set (preventing duplicate `sheet.id` collisions across layers) and tracks prior layer IDs incrementally in `inner` (`inner.slice()`), verified across multi-layer dressings, fastened closures, and folded sites (`AutoMovieKinematicsRigMaking.test.ts`, previously passed `4/4`).
- Approximation: reviewed and not applicable. Exact topological assembly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Delegates sheet writing and link inertia to `@automovie/physics` with no global caches or `WeakMap`, requiring zero playback solves and preserving exact edit/restore parity across multi-layer dressings, unsewn layers, fastened closures, and folded sites (`AutoMovieKinematicsRigMaking.test.ts`, previously passed `4/4`).

- satisfied: true

# src/services/AutoMovieKinematicsRigMaking.ts#AutoMovieKinematicsRigMaking.environment

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Builds an unadmitted `IMade` rig for an environment (static `ground` link plus optional parent-before-child moving `ridingPlaces` links, ground patch sites, anchors, obstacles, and materials) via `src/internal/rig-making/environmentRig.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates rigid transforms, flat ground patches, and flat-patch region triangulation (`AutoMovieGeometryPlanarAreaOperations.triangulateRegion`) to `@automovie/geometry` (prior local ear-clipping triangulation has been retired). Directly verified via `AutoMovieKinematicsRigMaking.environment` in `src/internal/clearance-measuring/prepareReader.test.ts:27`, `src/internal/staging-opening/readDeclaration.test.ts:19,73` (static yard and moving ship riding links with simultaneous obstacle replacement), and `src/internal/rig-making/environmentRig.test.ts`. In earlier testing of `environmentRig.ts`, all three test files passed (overall 934/935 files, 6,380/6,381 tests, with `AutoMovieKinematicsMotionAddition.test.ts:193` as the only failure).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Takes a dedicated fast path when `ridingPlaces.length === 0`, skipping riding-link ordering, prefix matching, and flat-patch triangulation completely (`environment static-only fast path skips riding-link ordering and triangulation` in `AutoMovieKinematicsRigMakingControls.test.ts` verifies `ridingHoleReads > staticHoleReads`, single-link output, and edit/restore parity, previously passed `85/85` and `4/4`).
- Direct calculation: reviewed and applied. Converts collision shapes, grounds, anchors, and riding-place transforms directly in one pass without solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `environment`.
- Decomposition: reviewed and applied. Orders `ridingPlaces` parent-before-child via DFS (`orderRidingLinks`) and separates static ground solids from per-riding-link solids.
- Bounds: reviewed and not applicable. Exact topological/geometric conversion delegated to `@automovie/geometry`.
- Simplification: reviewed and applied. `src/internal/rig-making/environmentRig.ts` uses a `RideNode` path-segment prefix trie (`findRiding` is O(path length)) and delegates flat-patch triangulation with holes to `AutoMovieGeometryPlanarAreaOperations.triangulateRegion`.
- Approximation: reviewed and not applicable. Exact transform composition and polygon triangulation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `anchoredSolid`, `modelMaterials`, a `RideNode` prefix trie, `AutoMovieGeometryPlanarAreaOperations.triangulateRegion`, and `@automovie/geometry` transform preparers (`prepareCompose`, `prepareRelative`) per riding link with no global caches or `WeakMap`, requiring zero playback solves. In earlier testing of `environmentRig.ts`, `prepareReader.test.ts`, `readDeclaration.test.ts`, and `environmentRig.test.ts` passed (overall 934/935 files, 6,380/6,381 tests, with `AutoMovieKinematicsMotionAddition.test.ts:193` as the only failure).

- satisfied: true

# src/services/AutoMovieKinematicsRigMaking.ts#AutoMovieKinematicsRigMaking.garment

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Builds an unadmitted `IMade` rig for a standalone unworn garment (one loose sheet from flat laid pieces, sites, carried solids, and cloth materials, or `null` when `density` or `topology` is absent) via `src/internal/rig-making/garmentRig.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates piece laying to `@automovie/geometry` (`AutoMovieGeometrySheetMeshOperations.layPieces`) and cloth properties/sheet/inertia to `@automovie/physics` (`AutoMoviePhysicsClothProperties.prepare`, `AutoMoviePhysicsGarmentSheet.write`, `AutoMoviePhysicsLinkInertia.combine`). Previously checked in `src/services/AutoMovieKinematicsRigMaking.test.ts` (unsewn missing-density refusal, sewn garment creation, caller `fabric` reuse with `densityReads === 1`, folded-site warnings, two-panel seam-gap `missed` warnings, and edit/restore parity; previously passed `4/4`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns `{ success: false, value: null, errors }` immediately when `topology === null || density === null`, and skips `AutoMoviePhysicsClothProperties.prepare` when `cut.fabric` is already provided (`AutoMovieKinematicsRigMaking.test.ts` verifies `densityReads === 1` on guarded `cut` with `fabric`, previously passed `4/4`).
- Direct calculation: reviewed and applied. Delegates flat piece layout and sheet writing directly without running cloth simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `garment`.
- Decomposition: reviewed and applied. Separates geometry layout (`@automovie/geometry`), physics cloth material/sheet construction (`@automovie/physics`), and kinematics site/solid wiring (`garmentSites`, `garmentSolids`).
- Bounds: reviewed and applied. Emits a `missed` warning whenever flat layout seam gap exceeds `cloth.thickness` (verified on mismatched-length two-panel seam in `AutoMovieKinematicsRigMaking.test.ts`, previously passed `4/4`).
- Simplification: reviewed and applied. Reuses caller-supplied `cut.fabric` when present and builds the single-link rig directly.
- Approximation: reviewed and not applicable. Exact flat-piece topological layout.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `cut.fabric` when already prepared by the caller (`densityReads === 1`), delegates sheet/cloth math to `@automovie/physics` and `@automovie/geometry` with no global caches or `WeakMap`, requires zero playback solves, and preserves exact edit/restore parity (`AutoMovieKinematicsRigMaking.test.ts`, previously passed `4/4`).

- satisfied: true

# src/services/AutoMovieKinematicsRigMaking.ts#AutoMovieKinematicsRigMaking.model

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Compiles model products (`IModelSource`) into an unadmitted `IMade` rig (links, joints, couplings, sites, ends, loose springs/sheets/ropes/cords, materials, and symmetries) while collecting all declaration findings via `src/internal/rig-making/modelRig.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates model tree construction and symmetry charting to `@automovie/geometry` (`AutoMovieGeometryRigReadingOperations.{modelTree,chartSymmetries}`) and drag normalization to `@automovie/physics` (`AutoMoviePhysicsFluidDrag.normalizeLinks`). Verified directly via `AutoMovieKinematicsRigMaking.model` in `src/services/AutoMovieKinematicsRigMakingControls.test.ts` (`4/4` previously passed) and across looped/branched rigs in `src/internal/rig-making/loopedRig.test.ts` (`10/10` passed including `#8851`,, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Skips re-running `linkParts` when `withoutParts` returns `source === whole` (zero limp parts), omits `loose` when empty, and runs only the feature sub-builders applicable to the compiled model source (`modelRig.ts`, verified in `AutoMovieKinematicsRigMakingControls.test.ts` `4/4` and `loopedRig.test.ts` `10/10`).
- Direct calculation: reviewed and applied. Constructs rig links, joints, sites, loose items, and symmetries directly from compiled products without pose solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `model`.
- Decomposition: reviewed and applied. Separates rigid links from limp sheets/ropes/cords (`withoutParts`), delegates geometry/physics sub-steps to their owners, and builds independent rig facets while accumulating all findings.
- Bounds: reviewed and not applicable. Exact structural rig compilation.
- Simplification: reviewed and applied. `src/internal/rig-making/modelRig.ts` populates `taken` directly into a `Set` with plain loops (eliminating three spread/map allocations) and partitions `report` and `placed` findings into `errors` and `warnings` in a single pass instead of two `report.filter` scans (`AutoMovieKinematicsRigMakingControls.test.ts` `4/4` and `loopedRig.test.ts` `10/10` previously passed).
- Approximation: reviewed and not applicable. Exact structural compilation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `riding` (`linkParts`) when no limp parts are removed (`source === whole`) and delegates tree, symmetry, and drag calculations to `@automovie/geometry` and `@automovie/physics` with no global caches or `WeakMap`, requiring zero playback solves; verified with edit/restore parity in `AutoMovieKinematicsRigMakingControls.test.ts` (`4/4` passed) and `loopedRig.test.ts` (`10/10` passed).

- satisfied: true

# src/services/AutoMovieKinematicsRigMaking.ts#AutoMovieKinematicsRigMaking.partModel

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Builds an unadmitted `IMade` rig from a compiled part model (`IAutoMovieGeometryPartCompiled`) including joint-home range shifting, optional fill measurement, rolling bands, and named controls via `src/internal/rig-making/partModelRig.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates fill measurement to `@automovie/geometry` (`AutoMovieGeometryModel.measurePartFills`) and core rig assembly to `modelRig`. Verified directly via `AutoMovieKinematicsRigMaking.partModel` in `src/services/AutoMovieKinematicsRigMakingControls.test.ts` (`4/4` previously passed) and `src/internal/rig-making/partModelRig.test.ts` (`7/7` previously passed, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Skips `AutoMovieGeometryModel.measurePartFills(compiled)` and `compiled.scene.outputs` scanning completely when `extra?.fills !== undefined` (`outputReads === 0` verified in `AutoMovieKinematicsRigMakingControls.test.ts`, passed `4/4`), returns unchanged `compiled.joints` by identity when all `jointHomes` are `0`, and returns `made.value` directly without copying when `compiled.controls` is empty.
- Direct calculation: reviewed and applied. Shifts joint ranges by `home` and delegates directly to `modelRig` without solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `partModel`.
- Decomposition: reviewed and applied. Reuses `modelRig` directly rather than duplicating model rig assembly for part models.
- Bounds: reviewed and not applicable. Exact coordinate shifting and finding forwarding.
- Simplification: reviewed and applied. `src/internal/rig-making/partModelRig.ts` skips mapping `compiled.joints` when all `jointHomes` are `0` and builds `controls` in one plain `for...in` loop with `Object.hasOwn` instead of `Object.entries` + `.map` + `Object.fromEntries` (`AutoMovieKinematicsRigMakingControls.test.ts` `4/4` and `partModelRig.test.ts` `7/7` previously passed).
- Approximation: reviewed and not applicable. Exact structural rig construction.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses caller-supplied `extra.fills` (`outputReads === 0`), keeps `compiled.joints` by identity when all homes are `0`, delegates core assembly to `modelRig`, and uses no global caches or `WeakMap`, requiring zero playback solves; `AutoMovieKinematicsRigMakingControls.test.ts` (`4/4` previously passed) and `partModelRig.test.ts` (`7/7` previously passed) verify fill reuse, empty-controls passthrough, and edit/restore parity.

- satisfied: true

# src/services/AutoMovieKinematicsRigMaking.ts#AutoMovieKinematicsRigMaking.solid

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Converts one static environment collision shape (`IAutoMovieEnvironmentCollisionShape`) into an `IAutoMovieRigSolid` (terrain, hull, or primitive solid with material fallback `unknown`) via `src/internal/rig-making/anchoredSolid.ts`. Contains no motion-, action-, character-, or rig-specific branches. Directly verified via `AutoMovieKinematicsRigMaking.solid` across box, hull, and ground shapes, material fallback, and edit/restore parity in `src/services/AutoMovieKinematicsRigMakingControls.test.ts` (previously passed `85/85` and `4/4`) and `src/internal/rig-making/environmentRig.test.ts:50-56` (previously passed `87/87`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Direct constant-time descriptor conversion per shape.
- Direct calculation: reviewed and applied. Maps `ground` to `terrain`, `hull` to `hull`, and other primitives directly with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Shared helper reused by `environmentRig` and exported for callers converting individual shapes.
- Bounds: reviewed and not applicable. Exact shape conversion.
- Simplification: reviewed and rejected removing hull point copy. In `src/internal/rig-making/anchoredSolid.ts`, `points: [...geometry.points]` is required by `@automovie/interface` because `IAutoMovieRigSolid` declares hull `points` as mutable `IAutoMovieVector3[]` while `IAutoMovieEnvironmentCollisionShape` provides `readonly IAutoMovieVector3[]` (verified: removing the copy fails TypeScript with TS4104).
- Approximation: reviewed and not applicable. Exact shape conversion.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Shared directly by `environmentRig` with no global caches or `WeakMap`, requiring zero preparation and zero playback solves (`AutoMovieKinematicsRigMakingControls.test.ts` and `environmentRig.test.ts:50-56` previously passed `4/4` and `87/87`; hull point copy is mandated by the mutable `IAutoMovieRigSolid` interface contract).

- satisfied: true
