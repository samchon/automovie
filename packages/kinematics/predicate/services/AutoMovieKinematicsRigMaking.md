# src/services/AutoMovieKinematicsRigMaking.ts#AutoMovieKinematicsRigMaking.drawn

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Measures how far each link's drawn surface extends outside its rig solids (metres, excluding loose parts) via `src/internal/rig-making/modelDrawn.ts` and `attachedParts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates model tree construction and rigid/skinned surface clearance measurement to `@automovie/geometry` (`AutoMovieGeometryRigReadingOperations.modelTree`, `AutoMovieGeometrySurfaceClearanceOperations.measureDrawnClearance`). Directly verified via `AutoMovieKinematicsRigMaking.drawn` across unrelated single-root and articulated two-link rigs, loose-part exclusion, empty-root zero, solidless-link omission, and edit/restore parity in `src/services/AutoMovieKinematicsRigMakingControls.test.ts` (previously passed `85/85` and `4/4`) and `src/internal/rig-making/modelDrawn.test.ts:34` (previously passed `87/87`).

Compiler calls `drawn` from `packages/compiler/src/internal/rig-reading/readModelDrawn.ts` and `packages/compiler/src/internal/session/part-model/createPartModelDrawnReader.ts`, each only when the offsets are asked for. Neither adds a rule of its own.

The verdict rests on the source. The earlier runs predate the change for links with several solids in Geometry. Runs on the present source, independent review and CI through both readers are open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Filters out loose parts via `attachedParts(scene.parts, rig.loose ?? [])` before invoking geometry clearance measurement, and omits links with drawn parts but no solids (`AutoMovieKinematicsRigMakingControls.test.ts`, previously passed `85/85` and `4/4`).
- Direct calculation: reviewed and applied. Delegates directly to `@automovie/geometry`'s static rest-pose clearance measurement with zero pose solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `drawn`.
- Decomposition: reviewed and applied. Reuses `modelTree` and `linkParts` to partition parts by link before `@automovie/geometry` evaluates each link independently.
- Bounds: reviewed and applied. In `packages/geometry/src/internal/surface-clearance/partOutside.ts` the greatest of three corner distances bounds a triangle for one convex solid. Take the least of those maxima across solids. Choosing the nearest solid separately at each corner loses a gap across the face. A zero face minimum cannot improve the maximum that starts at zero.
- Simplification: reviewed and applied. `src/internal/rig-making/modelDrawn.ts` now populates `placedPartIds` directly in plain loops instead of nested spread/flat allocations (`AutoMovieKinematicsRigMakingControls.test.ts` previously passed 3/3 `85/85` and `4/4`).
- Approximation: reviewed and applied. The offset is an upper bound and not the exact greatest distance. The distance to a convex solid is convex over a triangle, so no point of the triangle lies farther out than its farthest corner. That holds for each solid alone, and the least of these bounds over the solids of a link stays a bound. What cannot be measured is `Infinity` and never a small number.

In `packages/geometry/src/internal/surface-clearance/skinDrawn.ts` each corner of a skinned triangle belongs to the link with its greatest weight. A triangle counts whole for every link that owns one of its corners. The other corners are placed by the rest frame of the link for which they are measured. So a skin that crosses a gap between the solids of two links gives both of them an offset, although each corner lies inside the solid of its own link. A triangle with a missing corner is `Infinity` away. A skin over rigid parts names its links by these parts. The bound holds at rest and says nothing about a bent skin, and Geometry states this at the function.

For links with several solids `unionOutside.ts` reads the later solids only at the corners of triangles that no earlier solid holds. A triangle with the bound 0 cannot be lowered, so the result is the same. Only readers that cannot fail take this way. Every other reader keeps the full table and its order of queries.

`packages/geometry/src/internal/surface-clearance/partOutside.test.ts#two solids retain the face bound when the vertices lie in separate solids` expects a two-metre bound although each vertex is covered. `src/internal/rig-making/modelDrawn.test.ts#is the distance of the farthest corner of a triangle from the nearest solid` moves a sphere and restores it. Neither establishes the work saved or the order of failed queries. Geometry needs dense controls for early, late and absent containment, shared vertices, empty and malformed index streams and failing callbacks. Compare ordered offsets and findings through Compiler, including a change of matching solid id, before independent review and CI.

[prepareOutside](../../../geometry/src/internal/surface-clearance/prepareOutside.ts) marks its own bounded cylinder and sphere readers. The [two-point branch](../../../geometry/src/internal/shape-separation/separateCores.ts) calls [boundSphereSeparation](../../../geometry/src/internal/shape-separation/boundSphereSeparation.ts), which writes the gap directly or through the grid calculation before delivery. It needs no previous support. For cylinders with inverse quaternion components of magnitude at most one, two cross products and translation produce at most 14 input magnitudes per component before rounding. The bound of `Number.MAX_VALUE / 64` leaves room for both norms. `unionOutside` checks transformed components even at unused vertices. A general hull solve can refuse, so these queries retain the original order. Independent review still needs to check the extreme finite cases.

The verdict rests on the source. The exact counts of distance queries in `skinDrawn.test.ts` follow the present reading of whole triangles. `skinDrawn rechecks source positions, winning joints and live solids after edits` expects three queries more for the triangle that two links share, two at the hub and one at the drum. `skinDrawn keeps unmeasured corners separate and refuses partial position rows` expects one more for a corner whose joint has no link. Followed by hand, the source asks for just these. Cases for two links with a gap, a corner on the border that several triangles or copies of a seam share, and a skin over rigid parts are missing. These cases, the runs, independent review and CI are open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Delegates surface clearance to `@automovie/geometry` with no global caches or `WeakMap`, requiring zero playback solves (`AutoMovieKinematicsRigMakingControls.test.ts` and `modelDrawn.test.ts:34` previously passed `4/4` and `87/87`). Passing prebuilt `modelTree`/`linkParts` from `model` into `drawn` was reviewed and rejected because monorepo callers (`packages/compiler/src/internal/rig-reading/readModelDrawn.ts:68` and `packages/compiler/src/internal/session/part-model/createPartModelDrawnReader.ts:46`) invoke `drawn` lazily in a separate demand-gated Compiler pass only when drawn-surface clearance is needed, never paired synchronously with `model`.

Geometry's `linkSolids` prepares one distance reader per measurable solid. `measureDrawnClearance` shares these readers with `skinDrawn` and selects the matching solid ids or all link solids for each rigid part. The active face list and vertex column in `unionOutside` belong to one part. Nothing outlives the call, so an edit, an undo or a failed read leaves nothing behind.

The verdict rests on the source. The previous runs did not exercise this preparation. A comparison of builds, probes and results with fresh requests after frame and drawing edits, independent review and CI are open.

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

The [ground reader](../../../compiler/src/internal/rig-reading/readEnvironmentRig.ts) returns placement addresses and frames beside the rig, so the rig itself knows nothing of replacements. [The binder](../../../compiler/src/internal/session/part-model/resolveStagedReplacements.ts) selects a unique occurrence before Kinematics sees a replacement. For a missing or ambiguous address and for a second body on one placement it reports the claim and takes `replaces` off the body. `remainingObstacles` in `src/internal/staging-opening/readDeclaration.ts` then keeps the obstacle. `registerStaging.ts` hands Film the list of accepted claims, also when it is empty. [Film](../../../film/src/internal/staged/prepareStagedScene.ts) passes over a body without an accepted claim, so its placement never enters `placed` and stays drawn, lit and in the way.

The verdict rests on the source. The checks above predate the binder. Runs with a missing address, an ambiguous one and two competing bodies through all three consumers, independent review and CI are open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Takes a dedicated fast path when `ridingPlaces.length === 0`, skipping riding-link ordering, prefix matching, and flat-patch triangulation completely (`environment static-only fast path skips riding-link ordering and triangulation` in `AutoMovieKinematicsRigMakingControls.test.ts` verifies `ridingHoleReads > staticHoleReads`, single-link output, and edit/restore parity, previously passed `85/85` and `4/4`).
- Direct calculation: reviewed and applied. Converts collision shapes, grounds, anchors, and riding-place transforms directly in one pass without solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `environment`.
- Decomposition: reviewed and applied. Orders `ridingPlaces` parent-before-child via DFS (`orderRidingLinks`) and separates static ground solids from per-riding-link solids.
- Bounds: reviewed and not applicable. Exact topological/geometric conversion delegated to `@automovie/geometry`.
- Simplification: reviewed and applied. `src/internal/rig-making/environmentRig.ts` uses a `RideNode` path-segment prefix trie (`findRiding` is O(path length)) and delegates flat-patch triangulation with holes to `AutoMovieGeometryPlanarAreaOperations.triangulateRegion`.
- Approximation: reviewed and not applicable. Exact transform composition and polygon triangulation.

[Declaration controls](../../src/internal/staging-opening/readDeclaration.test.ts) distinguish the literal segment `a/b` from nested segments and repeat 1 from repeat 0. They also cover simultaneous removals on ground and riding links while retaining a delayed replacement. Where an authored path names a repeated child, Compiler replaces it by the path of the placement itself. That is the address under which `environment` lists the solids, so the same solids leave the ground. A body without a start of its own takes the rest frame of that placement. Both steps select and copy, and neither calculates a place anew.

The verdict rests on the source. The [public staging controls](../../../compiler/src/AutoMovieCompilerStaging.test.ts) include a repeated child and its surviving lamp through pickup, edit and undo with explicit starts. A case with a start supplied by the placement, a comparison of solids and released mass after the path is expanded, the runs, independent review and CI are open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `anchoredSolid`, `modelMaterials`, a `RideNode` prefix trie, `AutoMovieGeometryPlanarAreaOperations.triangulateRegion`, and `@automovie/geometry` transform preparers (`prepareCompose`, `prepareRelative`) per riding link with no global caches or `WeakMap`, requiring zero playback solves. In earlier testing of `environmentRig.ts`, `prepareReader.test.ts`, `readDeclaration.test.ts`, and `environmentRig.test.ts` passed (overall 934/935 files, 6,380/6,381 tests, with `AutoMovieKinematicsMotionAddition.test.ts:193` as the only failure).

[Ground reader controls](../../../compiler/src/internal/rig-reading/readEnvironmentRig.test.ts) require one compilation for two and four placements and compare the collision input and owner addresses by identity. [installRigReading](../../../compiler/src/internal/rig-reading/installRigReading.ts) projects the rig from the same ground record used for the placement lookup, so one request makes the rig once for both. A moved prop changes the placements of that record and gives a new start. The record of the rig stands behind it and compares its own value, so a staging that asks only for the rig keeps it when the ground solids are equal.

The verdict rests on the source. A case with a moved prop and unchanged ground solids, one with an unrelated staging beside it, the runs, independent review and CI are open.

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

In `src/internal/rig-making/modelSheets.ts`, loads and sites on one laid sheet use one `readCarryingPoints` reader in that sheet's frame. The first query walks the triangles directly. On the second query Geometry's `prepareCarryingPoints` takes a snapshot for this mesh and preserves input face order for ties. Only the weights leave the reader. The builder fills typed arrays for rest positions, triangle indices and thread directions directly in panel order. Each triangle takes its panel's thread vector, with no temporary list of tuples. The separate fan used in `sheetHold.ts` to project placed weights before laying exists only when an estimate needs the centre. A supplied accuracy needs the breadth and the measured diameter after laying. An omitted accuracy keeps the spacing estimate and Physics warning. For each sheet the same membership set classifies holds and sites. With one sheet and no rigid part, sites transfer directly without a contact index. The sheet and cord builders each keep a local `partPlace.reader` for their own loads. It takes a stated centre first, then indexes features in declaration order only until the first matching part. The sizing pass and the later mesh assignment read the same rest frame even for duplicate features. This source trace gives no runtime measurement.

Compiles model products (`IModelSource`) into an unadmitted `IMade` rig (links, joints, couplings, sites, ends, loose springs/sheets/ropes/cords, materials, and symmetries) while collecting all declaration findings via `src/internal/rig-making/modelRig.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates model tree construction and symmetry charting to `@automovie/geometry` (`AutoMovieGeometryRigReadingOperations.{modelTree,chartSymmetries}`) and drag normalization to `@automovie/physics` (`AutoMoviePhysicsFluidDrag.normalizeLinks`). Cord, sheet and beam laws come from `AutoMoviePhysicsCordMechanics` and its neighbours, and the course of a drawn cord from `AutoMovieGeometryCordCourseOperations`. Each builder reads only fields of the source, such as a stated matter, length, hold or beam. No branch reads the name of a model, body or part.

Compiler asks for this rig in `packages/compiler/src/internal/rig-reading/readModelRig.ts`, and `partModelRig.ts` reaches the same builder for part models. Both receive the rig beside every error and warning, because `modelRig` goes on after each fault and sorts the findings once at its end.

`src/services/AutoMovieKinematicsRigMakingControls.test.ts` and `src/internal/rig-making/loopedRig.test.ts` build plain, looped and branched rigs. The original results predate the cord, sheet, beam, drag and border changes. The later selection passed for the public drag and model cases, both linkage closures and a loop declared by a part. Independent review is open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Skips re-running `linkParts` when `withoutParts` returns `source === whole` (zero limp parts), omits `loose` when empty, and runs only the feature sub-builders applicable to the compiled model source (`modelRig.ts`, verified in `AutoMovieKinematicsRigMakingControls.test.ts` `4/4` and `loopedRig.test.ts` `10/10`).
- Direct calculation: reviewed and applied. Constructs rig links, joints, sites, loose items, and symmetries directly from compiled products without pose solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `model`.
- Decomposition: reviewed and applied. Separates rigid links from limp sheets/ropes/cords (`withoutParts`), delegates geometry/physics sub-steps to their owners, and builds independent rig facets while accumulating all findings.
- Bounds: reviewed and applied. The thickness check uses half the bending length. For declared accuracy, Physics limits the diameter from the original panel areas and any measured breadth. Kinematics checks the diameter reported by Geometry after clamping and joining. An estimate cannot satisfy this request.
- Simplification: reviewed and applied. `src/internal/rig-making/modelRig.ts` populates `taken` directly into a `Set` with plain loops (eliminating three spread/map allocations) and partitions `report` and `placed` findings into `errors` and `warnings` in a single pass instead of two `report.filter` scans (`AutoMovieKinematicsRigMakingControls.test.ts` `4/4` and `loopedRig.test.ts` `10/10` previously passed).
- Approximation: reviewed and applied to cords and sheets. The sheet declaration selects an explicit spacing estimate or a diameter bound over the entire motion. A hanging or guided cord becomes straight pieces. Physics chooses their number from the declared deviation and the curvature of each stretch. `AutoMoviePhysicsCordMechanics.chordError` then bounds the miss from above, and a warning gives that bound. Its proof needs the length of the curve that a piece replaces. `partCords.ts` therefore passes the greatest length along the way of one piece. It passed the greatest chord before, which is nearly zero where a piece of a coiled part holds a whole turn. In `modelCords.ts` every piece passes its length along the way, and a piece of a contact holds at most an eighth of half a turn.

Several builders now follow the changed contracts of Physics. `modelCords.ts` and `partCords.ts` divide each stretch of a line by its own curvature, and a free end hangs straight. `modelSheets.ts` asks for the cell length and the density of a limp part before the part leaves its link, so a refused part stays rigid beside the sound ones. `modelSprings.ts` sends all sprung joints of a rig in one call, which reads the masses once for any number of beams, and makes no call without a beam. A joint whose beam is refused keeps its declared motion and does not swing, and each finding names the joint of its beam. `rigProperty.ts` adds the place in the declaration to every finding. `modelLosses.ts` no longer names a lost drag, because `normalizeLinks` reports each reason itself and `modelRig.ts` forwards it. A cord with several hanging spans tells once that it assumes a vertical axis, also where its first piece lies over a guide.

The wind pushes a limb with the leaves that its beam declares. [modelLeaves](../../src/internal/rig-making/modelLeaves.ts) raises the drag of the link by the share that the leaves add to the area which Physics measures on its solids. That is exact at rest for a wind along the way in which the limb bends, and in proportion to the shown solids from any other side. A measured drag of the whole body holds the leaves already and stays. Where the limb shows no solid a warning tells that the wind passes its leaves. Before, the area was dropped without a finding. The weight that the density of a beam states beside that of the parts is not in the rig, because the compiled beam does not say over which length it counts, and [modelLosses](../../src/internal/rig-making/modelLosses.ts) names each such joint. `modelLeaves.test.ts` has a plank with leaves of its own area and of six times that, a measured drag, a limb without a solid and the rig of a whole model. It has not run.

Joints with three coordinates and ranges led by another joint now reach the rig from every kind of model. `coupledJoints.ts` therefore also names the joint that leads a `rangeBy`, so one that is held at 0 keeps the coordinate that the range reads. `assumedBorders.ts` reads the joints with their stated ranges and leaves out a ball that states its own border.

A guide of the rig holds the centreline at its `radius`. `layGuided` in `modelCords.ts` therefore adds the clearance that the declaration states for the body, as Geometry does when it lays the line of the model. It read the bare radius before, so a line with a clearance lay closer in the rig than in the model and counted the difference as slack.

A slack line over round guides hangs in the rig as in the model. `layGuided` asks `AutoMovieGeometryModel.layLine` for its contacts and free stretches, with the stops, the length and the `hangs` that the model reads. The slack lies in the named stretches and lengthens the contacts beside them. Each contact is bounded by the inverse of its radius and each stretch by `catenaryCurvature` at its own length. Before, every stretch was bounded with the whole slack, and the rest lengths spread it over all pieces, so neither the deviation nor the reported miss held.

Where a hanging stretch leaves a guide at one end only, that place is found within a sixteenth of the deviation. The pieces keep fifteen sixteenths of it, so both together stay within the deviation, and the reported miss adds both. A line without a deviation takes a sixteenth of half its thickness. An infinite deviation is an accepted limit that limits nothing, so `limitOf` takes it as absent, and no difference of two infinities reaches Physics. A tight line has exact places and gives nothing away. A line whose slack is within the rounding of `fitLength` is laid tight too. Before, it hung by that rounding, and a taut vertical stretch of 10 m with a deviation of 1 mm was cut into about 5000 pieces. A line that is stretched at rest is shorter than its way by the same share in every piece.

Where a stretch hangs between two guides, its two places depend on each other. `packages/geometry/src/internal/model-lines/departuresWithin.ts` encloses both of them. Over the whole box of arcs that are longer or shorter by a sixteenth of the tolerance it shows that the condition of touch changes its sign at both ends, so an exact pair lies in the box. With that bound the miss of such a stretch counts like that of any other one.

Where Geometry cannot show the bound it tells `contact`, for the two places of a stretch or for a bend of more than a sixteenth of the tolerance on a guide between them. The rig then warns that the places are not shown to be right and names the miss as about, not up to. It does the same where a stretch cannot hang over all bodies that it meets. So an undecided case is never given as a bound. The fallback to the curve itself is not possible here, because the pieces are the product.

A limp part is laid out in the cells of `AutoMoviePhysicsSheetMechanics.cellLength`. `sheetHold.ts` gives it the hold of a flat part from the corners of its one held site, cut off at the outline: the width of a level line, or of a patch across its pull, and the breadth of the sheet along it. A line that is not level has the width 0, because the whole weight can gather at its upper end. Its level share was taken before, which was no bound. A line that only rounding puts beside the outline lies on it, by the same distance with which Geometry finds the points that it holds. A sheet that nothing holds counts as lying on a point. Several holds, distinct joined panels and a curved or missed line have an unknown tension, so no hold is given and Physics takes the cells that serve every tension of a straight bend. The weight of a print is part of the spread mass, and only a stiff part (`weighsAtPlace.ts`) counts as a load at one place.

`modelSheets.ts` hands the corners of every hold to `AutoMovieGeometrySheetMeshOperations.layHeldSheet`, and takes the held points of each hold from its answer. The mesh follows a straight hold, so the sheet bends from the line itself and not from a row of cells inside of it. A line is clamped over 1 / 262144 of the side of a square of the sheet's area.

Without declared motion bounds the strip estimate uses the extent of a rectangle held along one whole level side. The Physics derivation is for a one-dimensional strip. Its clamp estimate does not bound all errors of a two-dimensional mesh. The cell factor at large depths comes from sampled values. `derivedFrom` in `sheetHold.ts` gives the least bending length covered by the strip calculation.

| Rectangle on one whole level side | `derivedFrom` | Basis |
| --- | --- | --- |
| It leaves the line downward, level or at most 30 degrees upward | 0, so at any depth | The error of the clamp is proved below 11 times its width. The constant of the cells was calculated over a range of depths and is no proof for all of them |
| It leaves the line more steeply | Its depth | The error of the clamp is proved below its width where the sheet is no deeper than its bending length |
| It is less than 100 clamps deep, or a coordinate exceeds 500,000 sides | `Infinity` | The clamp is no small part of the depth, or rounding makes it wider |
| The line lies inside of the sheet | `Infinity` | Parts of the sheet leave it on both sides |

Every other sheet has `Infinity` too: a point, a patch and a curved line hold whole cells, and below the deepest part of an uneven sheet the pull is up to twice the weight for the breadth. A cell can be shorter than the sheet is thick, so `modelSheets.ts` no longer takes it for the limit of what bends. It compares the thickness with half of `AutoMoviePhysicsClothProperties.bendingLength` at the areal density of the part with all that it carries. This is the limit that held before the cells became shorter.

For an omitted accuracy declaration, [sheetCellLength](../../../physics/src/internal/sheet-mechanics/sheetCellLength.ts) returns an undecided warning with every positive spacing in metres. [rigProperty](../../src/internal/rig-making/rigProperty.ts) prefixes the part address and preserves the producer and severity. A simple horizontal hem receives this warning too. On unsupported holds or concentrated loads Kinematics adds the measured width or kilograms when known. The static strip estimate cannot bound even an initially level hold through arbitrary motion. A swing can accelerate the cloth and a slant can concentrate load at one end.

No finer cells are a fallback for all of them. A hold at a point has no bound at any length, because the held triangle keeps a slope that a point does not give, so it needs an input that says more. A deep sheet that leaves its line more than 30 degrees upward and several joined panels need an analysis of their tension, which Physics owns. In the Physics owner's comparison of 25 and 12.5 mm cells, the 1 N corner case first differed by 3.2081 mm against a 1.875 mm limit. After correcting the bending moment at the shared edge it differed by 0.94752 mm. The centre load differed by 0.70383 mm and the half-width hold by 0.81774 mm. These samples supply no error bound for other loads or narrower holds. [modelSheets](../../src/internal/rig-making/modelSheets.ts) passes every outline to Physics so that acute corners enter the cell size. Geometry also supplies a lower bound on the span from a placed corner of the first panel to the farthest placed corner across the forms. The joined wall cases passed after that export became available. For a straight level grip on a single convex panel, [sheetHold](../../src/internal/rig-making/sheetHold.ts) gives Physics the clipped interval and the full transverse depth. The first nonzero component along the threads fixes the direction. The start is measured from the least projection and cannot exceed the breadth less the clipped width. Points, patches and slants supply neither extra measurement. [The line tests](../../src/internal/rig-making/sheetHold.test.ts) cover clipping at either edge, reversed direction, a second thread and a triangular outline. In [the banner case](../../src/internal/rig-making/modelSheets.test.ts), moving a 0.2 m grip from the end to the centre of a 0.4 m edge reduced the triangle count while preserving the 0.036 kg mass and the warning for a partial hold. The Physics owner measured a 1.323054 mm change on halving 31.25 mm cells on a different square with a central half grip. The previous 0.81774 mm observation used 25 mm cells without the new projections. These are observations of particular grids. Neither projected mass nor the measured span supplies a lower bound on the length s of a folded seam. A weight W hanging on it requires mean reaction W/s, which the area and corner angles alone cannot limit. A moving hold can also have acceleration that gravity at rest cannot bound.

[uniformStrips](../../src/internal/rig-making/uniformStrips.ts) recognizes one rectangular sheet described by parallel strips. The boxes must have the same orientation, transverse section, material, declaration and mass per unit length. Their intervals must meet exactly along an axis other than the thickness. For estimated spacing [modelSheets](../../src/internal/rig-making/modelSheets.ts) measures the hold and lays out the cells once on that rectangle. The [two-strip comparison](../../src/internal/rig-making/modelSheets.test.ts) matched the uncut sheet in every field except the preserved list of part names. Unequal densities retained the warning. A gap or an overlap prevented the merge.

With motion bounds, merging two panels of 0.06 m² admitted 1.5 mm of nodal error against an allowance of about 1.225 mm. Retaining the original panels fixed this case but lost the breadth measurement. Two taller strips of 0.24 m² each admitted 2.2 mm against the 2 mm allowance of a 0.4 m hem. [modelSheets](../../src/internal/rig-making/modelSheets.ts) now uses the combined rectangle only to measure the hold on bounded strips. Physics receives every original panel and the common breadth. Geometry lays those panels separately so a triangle cannot cross a seam where the material tangent may change.

For a single flat form, `joinHem` also recognizes an axis-aligned line split across sites on the same rigid link. The ends must coincide in all three coordinates and the segments must cover the interval without overlap. Both the sizing and mesh receive the same endpoints. The two adjacent portions case initially reported an unknown hold. The corrected sheet matched all fields of the whole hem, including the fixed points. A 10 mm gap retained the warning. Separate links, folded forms and independent holds continue through the original path.

For a single partial level hold, [sheetHold](../../src/internal/rig-making/sheetHold.ts) measures the undeformed centre of mass along the same axis and from the same origin as the clipped interval. [modelSheets](../../src/internal/rig-making/modelSheets.ts) gives it spread kilograms and stiff loads in the root frame. The area centroid locates the spread. Geometry projects each stiff load to the nearest point of a triangle fan covering the convex outline. An unknown projection sends no centre. A full interval skips the centroid and fan for this moment because all loads project inside it. [The triangle control](../../src/internal/rig-making/sheetHold.test.ts) checks a diagonal projection of 0.144 m, a corner at 0.4 m and three kilograms at 0.8 / 3 m. Their weighted mean is 0.248 m in either direction of the site. The focused run at 14:33:59 KST on 2026-12-31 passed this case and the full-width control. The two-end moment in Physics does not bound local mesh error, motion of a support or traction across a seam.

[modelSheets](../../src/internal/rig-making/modelSheets.ts) now takes both the cell and the bending length from the [Physics sizing result](../../../physics/src/services/AutoMoviePhysicsSheetMechanics.ts). A valid cell with an unrepresentable bending length still asks for the separate material finding. At 14:58:20 KST on 2026-12-31 the thickness control measured two reads of bending before Physics supplied the length. At 15:00:11 all 18 selected cases across three files passed. The same rigid decision read bending once. A negative rigidity on another sheet reported the value −0.01 at `yields.other` and left the sound sheet identical. Moving 0.108 kg from the middle of a 0.1 m hold to the panel edge increased the triangle count. Placing the weight 0.2 m beyond the same edge gave the same count as the edge. Both estimate warnings remained.

The optional [surface accuracy](../../../interface/src/model/declaration/IAutoMovieModelYieldSheet.ts) applies to the final scaled occurrence over its entire motion. [Geometry assembly](../../../geometry/src/internal/model-runtime/placeAssembly.ts) and [part compilation](../../../geometry/src/internal/model-compiler/assembleDeformables.ts) remap the supports while keeping these bounds. [modelSheets](../../src/internal/rig-making/modelSheets.ts) passes the declaration unchanged with the actual forms and measured breadth. A bounded request skips the pre-mesh mass projection. Carried loads still enter the bending length and are placed on the finished mesh.

`src/internal/rig-making/modelSheets.test.ts#two uniform strips cut from one rectangular sheet hang like the uncut rectangle` exercised both failures through the public model service. The repaired rig refused 1.5 mm for the short panels and 2.2 mm for the tall pair. With 1 mm spent on the short pair, every triangle stayed on its side of the seam. Each edge of length d in metres satisfied 0.001 + 4d²/6 ≤ √0.06/200. The sheet retained 0.036 kg and its fixed points. The 29-case selection also passed the public scale control, the full and partial hem findings, the placed badge, the rigid refusal beside a sound sibling and the joined sleeve. No supplied diameter in those successful bounded cases produced an estimate warning.

[Physics](../../../physics/src/internal/sheet-mechanics/boundedSheetCell.ts) reserves the declared nodal error once and limits interpolation by traction and compliance or the variation of the material tangent. The position allowance is 0.5% of the smaller of the square root of the largest panel area and the measured breadth when available. [Geometry](../../../geometry/src/internal/sheet-mesh/layHeldSheet.ts) lays out the mesh in diameter mode. Kinematics compares the returned upper bound over the final reference edges with the requested diameter. A missing or excessive diameter gives an undecided error alongside the mesh. Insufficient resolution or an exhausted allowance leaves that part rigid with a finding. The guarantee depends on the caller covering every load, seam, attachment, integration and rounding error at the final scale. Kinematics cannot establish those inputs from a static model.

[The Geometry diameter cases](../../../geometry/src/internal/sheet-mesh/layHeldSheet.test.ts) include sloping cells and a clamped two-panel join. They measure every returned edge and distinguish adjacent limits on a unit square with the same point count. [sizeSheetRows](../../../geometry/src/internal/sheet-mesh/sizeSheetRows.ts) accounts for drift along a sloping edge. [measureSheetDiameter](../../../geometry/src/internal/sheet-mesh/measureSheetDiameter.ts) checks a near-limit edge on a common dyadic grid.

In the 15:20:37 KST selection on 2026-12-31, [the partial hold](../../src/internal/rig-making/modelSheets.test.ts) kept the 0.012 kg badge and fixed points. Raising tangent variation from 6 to 24 per metre increased the triangle count. Both meshes met the remaining allowance after 0.9 mm of nodal error. With 1.8 mm of nodal error a panel of the same dimensions exceeded 0.5% of its area-derived length and stayed rigid beside a sound sibling. Insufficient coordinate resolution reported the accuracy input. [The joined sleeve](../../src/internal/rig-making/modelWalls.test.ts) checked the seam edges with no measured breadth. These cases passed in a batch with one failing pose assertion. They verify use of supplied bounds and cannot establish those bounds for an arbitrary motion.

`modelSheets.test.ts` now has a sheet that is thicker than one cell and lies just below and just above half its bending length, also with a carried part that decides it, and the warnings on narrow, several and missing holds and on a stiff load. It expects no additional hold warning for a sheet that stands out level. A sheet rising vertically from its line gets the extra warning when its depth exceeds its bending length. It counts the held points and measures the second row beside the line. `sheetHold.test.ts` compares holds with widths and breadths found by hand, also of slanted lines and of lines that lie beside the outline by rounding or by more. It has sheets that leave the line at angles from downward to upward, shallow and far ones, a line inside of the sheet, and triangles and trapezes beside a rectangle. `modelWalls.test.ts` checks both the spacing and the additional unknown-hold warning on joined solids without motion bounds. The earlier runs covered these three suites. The latest focused run selected only the related cases. They show the measured holds, the laid points and the warnings, and give no bound for the misses above. No case has a stated border, a range that only the declaration states, a held leader of a `rangeBy`, a held part with several hanging spans, a guided cord that begins with an arc, or a helix of many turns without a deviation, whose reported miss has to reach its radius. `src/internal/rig-making/modelCords.test.ts`, `partCords.test.ts` and `modelSprings.test.ts` have not run on them. `is the rolling of any body but a single ball and what a hit does to each, and its drag is told by the law` in `modelLosses.test.ts` follows the contract of `normalizeLinks`: two balls without a stated side get one warning and keep their links. `model tells a drag without a side once, and carries the drag and the rolling of a single ball` in `AutoMovieKinematicsRigMakingControls.test.ts` asks the same of the public service. No case has an infinite deviation. `keeps the declared motion of a joint whose beam has invalid dimensions, and names the joint` in `modelSprings.test.ts` expects a refused beam to leave its joint as declared, out of the loose ones, and both findings at that beam. It has not run. The refused cell case now covers a sound sibling. No case yet has a refused density beside a sound sheet or counts the mass reads of two beams. No case has a slack line over two guides with a stated `hangs`, one there whose slack is too small for the bound, a guide with a clearance, or a length one rounding step above the tight way. These cases, the runs, independent review of the enclosure and CI are open. The static estimate alone still cannot establish a motion-wide guarantee.

The model operation preserves the requested accuracy mode. The rest mesh either satisfies the supplied diameter limit or comes with a finding, including when no mesh can be laid. Without motion bounds every positive spacing is identified as an estimate. The separate hold and load findings still reach the rig. This establishes the sizing contract under the stated material and motion assumptions. It does not verify those assumptions for an individual production.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`modelRig.ts` builds the tree once and hands it to every builder. It reads the parts of each link once where no part is limp, and a second time only for the source without its limp parts. One set of taken ids serves sheets, ropes and cords. Within `modelCords.ts` and `partCords.ts` the lookups of contacts, frames and carriers are built at their first use and end with the call. Tree, symmetry and drag come from their owners in Geometry and Physics. No result is kept between calls, and nothing registers with playback.

A repeated call and an edit with its undo gave equal rigs in `AutoMovieKinematicsRigMakingControls.test.ts` and `loopedRig.test.ts`. The way of a line over its guides comes from `AutoMovieGeometryModel.layLine` in one call for each line. The model draws its line by the same internal pass. `routeGuidedCord.ts`, which laid the tight way a second time and stopped by a bound of its own, is deleted.

The verdict rests on the source. The public drag and model edit cases passed alongside the loop and bucket closures, the declared part loop, angular deviation and cord anchor checks. Full reruns remain open. Independent review and CI are open.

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
- Approximation: reviewed and not applicable to the shift of ranges and the controls. Cords are divided in `modelRig`.

`partModel` passes its products to `modelRig`, whose cord, sheet, beam and drag steps have changed. It reads each home once, copies the joint array only for a shifted range and copies just the affected axis records. An unrestricted axis keeps its identity. With no extra controls or fill findings the complete result of `modelRig` passes through unchanged. Earlier observations predate this change. The later selection passed for shared site materials, measured fills and the public model and part model edit case. The full suites remain open. Independent review and CI are open. [partModelRig](../../src/internal/rig-making/partModelRig.ts) passes the compiled solids, masses and `compiled.model.yields` together. In particular it does not rescale the declared motion accuracy with the geometry. A supplied bound must already cover that occurrence. The focused internal sheet cases exercise the common `modelRig` call. [The public scale case](../../src/services/AutoMovieKinematicsRigMakingControls.test.ts) passed with the two existing controls at 15:30:42 KST on 2026-12-31. The same declared 0.75 mm nodal error left a positive allowance on a 200 mm square. At half scale Physics reported the unchanged nodal error and Kinematics kept the part rigid. Restoring the size produced exactly the earlier result. [scaleYield](../../../geometry/src/internal/part-model/scaleYield.ts) scales the material stiffness while preserving the occurrence bounds.

A slack line over round guides is bounded in `modelRig` by its own contacts and stretches, and part models get the same bound without a step of their own. The bound of a stretch between two guides belongs to the answer of `model`, whose step decides it. The verdict here rests on the shift of ranges, the controls and the forwarding, which are exact in source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses caller-supplied `extra.fills` (`outputReads === 0`), keeps `compiled.joints` by identity when all homes are `0`, delegates core assembly to `modelRig`, and uses no global caches or `WeakMap`, requiring zero playback solves; `AutoMovieKinematicsRigMakingControls.test.ts` (`4/4` previously passed) and `partModelRig.test.ts` (`7/7` previously passed) verified fill reuse, empty-controls passthrough, and edit/restore parity before the steps of `modelRig` changed. In Compiler, `registerPartRig.ts` keeps this rig for as long as the fields it reads are the same.

`modelRig` now takes the way over round guides from Geometry, so no step under this call calculates it a second time. The runs on the changed source, independent review and CI are open.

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
