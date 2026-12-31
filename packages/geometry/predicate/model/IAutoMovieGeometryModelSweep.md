# src/model/IAutoMovieGeometryModelSweep.ts#IAutoMovieGeometryModelSweep.pieces

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[modelSweepGeometry](../../src/internal/model-runtime/modelSweepGeometry.ts) resolves the supplied endpoints with the reader's [modelState](../../src/internal/model-runtime/modelState.ts). Its `pieces` calls [sweepPieces](../../src/internal/model-sweep/sweepPieces.ts) for the coordinate rows between them. [Physics modelSweep](../../../physics/src/internal/model-sweep/modelSweep.ts) requests those rows after rejecting unreadable obstacles. Physics chooses the contact method and the winning part. The same rows describe a delayed follower and the joint driven by a changing form.

`packages/compiler/src/modelSweep.test.ts#a follower that waits for its leader is met where its table has begun to move it` expects first contact at 0.875. `packages/compiler/src/modelFormSweep.test.ts#a sweep follows the bend of a table that a channel drives` bounds contact at the first interior knot. For a product, Physics reads the law and its coordinate rates from the first moment. Only Physics combines those rates with the posed solids and the contact threshold.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. `sweepPieces` has access to joints, laws, drives and stated rig, with no drawing or mass aggregation. The Physics slider control counts zero calls without readable obstacles and one for each batch of two or four spheres.
- Shape construction: Reviewed and inapplicable. Rows hold joint and channel values. Posing and form evaluation follow only at the consumer.
- Spatial queries: Reviewed and inapplicable. Knot subdivision receives no surface or obstacle coordinates.
- Coupling: Reviewed and applied. Direct table leaders give a finite list of candidate phases. A set of leader ids for each distinct phase shares one row across simultaneous breaks. Nested tables, products, repeating tables, one-way constraints, pushes and line drives retain the original transmission evaluator. No loop enumerates laps.
- Numerical decisions: Reviewed and applied. [binary64SumProductsSign](../../src/internal/binary64/binary64SumProductsSign.ts) tests from + phase × (to − from) − knot on the supplied values. Each interior direct knot needs one sign, then each distinct leader at a retained phase needs a second sign for its actual row. A failed comparison takes the original law. No distance weld suppresses a representable break.
- Approximation: Reviewed and applied for products. [sweepFollowerRates](../../src/internal/model-sweep/sweepFollowerRates.ts) bounds independent coordinate travel by endpoint difference. A follower with rate R can be at most R/2 from the nearer endpoint value. Ratio terms scale both magnitude and rate. Each continuous table uses the greatest absolute slope over the enclosed input range, including every slope for a repeating table. A product uses the sum of each factor's rate times the other's magnitude. Positive products and sums round outward. A moving line drive or switching push without a finite bound gives infinity. Physics evaluates the original law at interior poses.

`src/internal/model-sweep/sweepPieces.test.ts#an affine table keeps both sides of a narrow peak next to an endpoint` requires exactly four rows in each direction, including a unit peak at 2⁻⁴⁴ and its return at twice that phase. The former weld would omit both. The product and plateau controls below exercise the alternative path.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[modelSweep](../../../physics/src/internal/model-sweep/modelSweep.ts) calls `pieces` once for a request with readable obstacles. [advanceSweep](../../../physics/src/internal/model-sweep/advanceSweep.ts) uses those same rows for movement, interpolation and rates. [sweepPieces](../../src/internal/model-sweep/sweepPieces.ts) retains no rows between calls. Within one product transition, the local `known` map evaluates a shared leader bound once per id, including when that leader also multiplies another term. The bound depends on both endpoint rows and the published laws. A changed endpoint, replacement publication or undo receives its own map. Storage grows with referenced coordinates, independently of the number of pairs and probes.

- satisfied: true

# src/model/IAutoMovieGeometryModelSweep.ts#IAutoMovieGeometryModelSweep.IMotion.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[sweepPieces.at](../../src/internal/model-sweep/sweepPieces.ts) supplies the original [modelState](../../src/internal/model-runtime/modelState.ts) calculation for an interior phase when a transmission needs its original law. [advanceSweep.scene](../../../physics/src/internal/model-sweep/advanceSweep.ts) asks for the coordinates at the phase it needs for a separation measurement. The same evaluation drives a slider directly and a plate behind a table with two crossings. Geometry chooses no obstacle, phase step or winner.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The callback supplies coordinate rows only. `src/internal/model-sweep/sweepPieces.test.ts#a downstream table follows both crossings of a product between equal endpoints` expects zero interior evaluations during setup and one for each of four requested phases.
- Shape construction: Reviewed and inapplicable. The evaluator receives coordinates and a prepared transmission function. Posing and shape sampling occur later.
- Spatial queries: Reviewed and inapplicable. The evaluator has no spatial search, obstacle or witness.
- Coupling: Reviewed and applied. Only independent rows and the free input to a push are interpolated. The prepared dependency order evaluates ratios, tables, products and sums, even for a follower declared before its leaders. The test uses t(1−t) crossing 3/16 at 1/4 and 3/4, a unit peak at 1/2 after the table and a plateau on an independent branch.
- Numerical decisions: Reviewed and applied. Equal leader coordinates retain their value. The model's existing table and range rules apply. The callback performs no contact predicate. Request findings for the two ends are collected once in [modelSweepGeometry](../../src/internal/model-runtime/modelSweepGeometry.ts).
- Approximation: Reviewed and applied. No follower fit is used. `packages/compiler/src/modelSweep.test.ts#a product follower crosses a two-millimetre gap between equal chord endpoints` compares the public sweep with the rising root of (1+t)(9/8−t) for two transition lengths and both obstacle orders. A 4 mm gap exceeds the 1/256 m peak excursion. This checks the model law at the consumer. Transport of binary64 placement error into a separation decision belongs to the core and Physics clauses below.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader's `modelState` already has the order of dependencies and the prepared tables. The closure captures that function, the two endpoint states and the driven ids for this request. It builds one input for each requested phase. The two endpoints come from the existing moments. `advanceSweep.scene` shares the current row's pose between pairs at that phase. The four out-of-order reads in the table control distinguish evaluating the supplied phase from advancing mutable transmission state. A subsequent request captures its own endpoints even on the same reader.

- satisfied: true

# src/model/IAutoMovieGeometryModelSweep.ts#IAutoMovieGeometryModelSweep.pose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[modelReader](../../src/internal/model-runtime/modelReader.ts) prepares [poseModel](../../src/internal/model-runtime/poseModel.ts) for the published model. [modelSweepGeometry](../../src/internal/model-runtime/modelSweepGeometry.ts) binds one coordinate row at a time. [Physics modelSweep](../../../physics/src/internal/model-sweep/modelSweep.ts) requests a base with the moving joints at home for projection or the initial pose for bent transmissions. [advanceSweep.scene](../../../physics/src/internal/model-sweep/advanceSweep.ts) supplies affine rows or the original product law when measuring remaining pairs. Geometry does not decide which instant to advance to.

`packages/compiler/src/modelSweep.test.ts#a lid on two hinges of one axis closes by the sum of their turns` checks a two-link pose against 45 degrees. `packages/compiler/src/modelFormSweep.test.ts#a sweep meets what the surface of a changing solid reaches` checks an off-rest channel.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. `poseModel` returns its rest pose for home joints without channels. Per-part access uses `partAt` when available. [prepareSweepSpace](../../src/internal/model-runtime/prepareSweepSpace.ts) inherits untouched model data without evaluating deferred mass properties.
- Shape construction: Reviewed and applied. [prepareFormedSolids](../../src/internal/part-model/prepareFormedSolids.ts) samples a changed form on a solid read. A model with forms or spans stays in its original frame because those providers can supply additional world coordinates.
- Spatial queries: Reviewed and inapplicable to binding a pose. The caller obtains shapes and cores separately.
- Coupling: Reviewed and applied. `deltaAt` follows parents before evaluating the requested joint. A common translation changes only the root frames, part positions, collider positions and obstacles. Child transforms stay relative.
- Numerical decisions: Reviewed and applied. Home coordinates compare directly. Every common-origin subtraction uses the FastTwoSum remainder, with larger magnitude first. A nonzero remainder on either side keeps the entire request in the original frame. The scale test controls the cost of preparing a local frame and decides no contact.
- Approximation: Reviewed and applied. The pose consumes the supplied row. [Physics](../../../physics/src/internal/model-sweep/advanceSweep.ts) widens the separation interval for the frame path, separately from the core query. A gap that still straddles the threshold cannot certify clearance. `packages/compiler/src/modelSweep.test.ts#a three-metre stroke survives a common translation with four-metre spacing` compares the forward and reverse phases and an offset miss at zero and ±2⁵⁴ metres.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The closure in [modelSweepGeometry](../../src/internal/model-runtime/modelSweepGeometry.ts) uses the reader's `poseModel`. [modelReader](../../src/internal/model-runtime/modelReader.ts) also retains at most one translated preparation per publication. The first sweep with admitted obstacles decides whether that preparation is useful. A later obstacle can decline the shift without changing what the next request sees. [advanceSweep](../../../physics/src/internal/model-sweep/advanceSweep.ts) uses the supplied initial pose for workspace sizing and the phase-zero scene. `modelSweep` passes it whenever the base already represents the start. A separate pose is needed when projection removed an initial displacement. Equal-phase entries share the current scene. The pose arrays belong to that row and the prepared rest frames to its model. `packages/physics/src/services/AutoMoviePhysicsModelSweep.test.ts#a slider shares its start and contact placements across simultaneous sphere hits` requires zero poses without obstacles, two poses for N coincident hits and 2N for the individual controls at N = 2 and 4.

- satisfied: true

# src/model/IAutoMovieGeometryModelSweep.ts#IAutoMovieGeometryModelSweep.tell

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[Physics modelSweep](../../../physics/src/internal/model-sweep/modelSweep.ts) tells a reference error for a missing moving collider or an uncertain result for a stalled winning pair. [modelSweepGeometry](../../src/internal/model-runtime/modelSweepGeometry.ts) supplies the producer `model.sweep` and appends the specified segments, reason and part through [ModelIssues.tell](../../src/internal/model-runtime/ModelIssues.ts). [modelResult](../../src/internal/model-runtime/modelResult.ts) returns the sample alongside findings. The same callback accepts any ordinal and part id.

`packages/compiler/src/modelSweep.test.ts#a moving part without a collider is told and the others are swept` requires the part path and the surviving hit. The Physics slider control supplies an unbounded rate after a rejected obstacle. It expects one uncertainty at obstacle index 1 and a phase-zero sample naming the moving part.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. `ModelIssues.tell` appends one relative error via [familyFinding](../../src/internal/family/familyFinding.ts). No geometry or mass is requested. The slider control fails on any call for its ordinary hits and requires exactly one call on the unbounded transition.
- Shape construction: Reviewed and inapplicable. The callback receives a part id and no shape specification.
- Spatial queries: Reviewed and inapplicable. The callback performs no lookup or witness selection.
- Coupling: Reviewed and inapplicable. A finding appends to one question without solving a joint.
- Numerical decisions: Reviewed and inapplicable. The solver supplies the uncertainty decision. The callback preserves the source index.
- Approximation: Reviewed and inapplicable. The supplied reason and part id pass through without an estimated replacement.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[modelReader.batch](../../src/internal/model-runtime/modelReader.ts) invokes [modelResult](../../src/internal/model-runtime/modelResult.ts) separately for each prepared request. The captured collector is local to that invocation. `packages/compiler/src/modelSweep.test.ts#both hinge stops and independent obstacle faults are reported in request order` checks three adjacent results, including an unaffected last read. Each append belongs to a single result. No obstacle or part finding survives a corrected request or an undo in the next collector.

- satisfied: true

# src/model/IAutoMovieGeometryModelSweep.ts#IAutoMovieGeometryModelSweep.IPose.joint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[modelSweepGeometry](../../src/internal/model-runtime/modelSweepGeometry.ts) exposes the model-space joint frame from [poseModel](../../src/internal/model-runtime/poseModel.ts). [advanceSweep.closing](../../../physics/src/internal/model-sweep/advanceSweep.ts) requests the posed pivot for each moving turn. Slide speed uses a direction norm independent of frame rotation. The frame itself makes no clearance decision.

`packages/compiler/src/modelSweep.test.ts#a folding door of two leaves is decided` checks a counter-rotating child against a ball. `packages/compiler/src/modelSweep.test.ts#a part on two slides goes as far as both together` checks parallel slides. A nonlinear turn uses the same posed translation to enclose pivot reach.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The `joint` closure in `poseModel` asks for the named joint's delta. No mass calculation or part mesh is needed for this frame.
- Shape construction: Reviewed and inapplicable. The output is a transform alone.
- Spatial queries: Reviewed and inapplicable. The frame is found by id rather than a spatial search.
- Coupling: Reviewed and applied. `deltaAt` composes the ancestor delta with each local axis displacement from home. Physics includes subsequent slide offsets on the same joint and all descendant travel when enclosing the pivot radius.
- Numerical decisions: Reviewed and applied. The home shortcut tests supplied values directly. A held displacement bypasses the projection shortcut. The frame lookup makes no contact decision.
- Approximation: Reviewed and applied. The original angle and parent path determine the pivot. [advanceSweep](../../../physics/src/internal/model-sweep/advanceSweep.ts) counts every ancestor and axis, includes angular sensitivity and adds a frame allowance for both the pivot and carried point. An unbounded reach prevents a positive step. The two-leaf control above exercises opposing turns at different pivots.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[poseModel](../../src/internal/model-runtime/poseModel.ts) builds rest frames and a joint order once for the model. The posed `jointFrames` and `deltas` arrays keep values within one coordinate row. [advanceSweep](../../../physics/src/internal/model-sweep/advanceSweep.ts) can ask for the same frame for several obstacles. Each frame slot is filled at most once per pose. The delta slot distinguishes an unvisited parent from a visited one with zero displacement. An edited coordinate or undo gets fresh slots, while prepared axis rotations and rest inverses depend only on the published axes and frames.

- satisfied: true

# src/model/IAutoMovieGeometryModelSweep.ts#IAutoMovieGeometryModelSweep.IPose.shapes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[modelSweepGeometry](../../src/internal/model-runtime/modelSweepGeometry.ts) delegates to [posedPartSolids](../../src/internal/model-runtime/posedPartSolids.ts) for the requested drawing ordinal. It reads that pose's channel-dependent shapes and applies the change from rest in model coordinates. [Physics modelSweep](../../../physics/src/internal/model-sweep/modelSweep.ts) checks the array for a missing collider and requests exact box overlaps only where the carrier permits them.

`packages/compiler/src/modelSweep.test.ts#a skew cube meets the slider on an edge cross axis` requires contact at 1/32. `packages/compiler/src/modelFormSweep.test.ts#a sweep meets what the surface of a changing solid reaches` distinguishes two fixed channel values during a turn. Both use the requested part's solids.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. `posedPartSolids` reads one part and returns immediately for an empty solid list. Stationary supports have no moving carrier, so Physics skips the read.
- Shape construction: Reviewed and applied. [prepareFormedSolids](../../src/internal/part-model/prepareFormedSolids.ts) uses stored home solids or the sample for the supplied channel. Identical transforms reuse the array.
- Spatial queries: Reviewed and applied. [sweepEnclosure](../../src/internal/model-sweep/sweepEnclosure.ts) takes component maxima for hulls and rounds capsule axial extent upwards. Physics expands the opposing enclosure by the advanced contact distance in each local direction. The slider control distinguishes an initial half-micrometre gap from two micrometres.
- Coupling: Reviewed and applied. The pose includes the parent chain before `posedPartSolids` composes the part transform with the inverse rest transform.
- Numerical decisions: Reviewed. Object identity permits the unchanged-transform shortcut. No root or contact sign is selected here. Check results for numerically equal but distinct transforms.
- Approximation: Reviewed and applied. The rigid projection uses rest solids where no held displacement requires a composed placement. The common-origin control above would lose the three-metre shift if it were added to 2⁵⁴ before subtracting the rest frame. Exact rebasing preserves that shift. When a held transform needs composition, Physics advances from placed cores with a separate error interval.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[modelSweep](../../../physics/src/internal/model-sweep/modelSweep.ts) reads the base shapes before the obstacle loop. [posedPartSolids](../../src/internal/model-runtime/posedPartSolids.ts) prepares a composition once for all solids of a moved part. [prepareFormedSolids](../../src/internal/part-model/prepareFormedSolids.ts) retains samples and replays their findings. `src/internal/part-model/prepareFormedSolids.test.ts#a shape that cannot be built between its rows is told to every question and equal values share one array` checks eviction and repeated faults directly. A rigid pose change affects the placement. A different channel sample can also change the solid array. Neither operation is repeated per obstacle.

- satisfied: true

# src/model/IAutoMovieGeometryModelSweep.ts#IAutoMovieGeometryModelSweep.IPose.cores

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[modelSweepGeometry](../../src/internal/model-runtime/modelSweepGeometry.ts) gives [prepareModelCores](../../src/internal/model-runtime/prepareModelCores.ts) the current solid array and posed part. [Physics advanceSweep](../../../physics/src/internal/model-sweep/advanceSweep.ts) sizes its workspace from the initial rigid placements and calls [separateCores](../../src/internal/shape-separation/separateCores.ts) on those same cores. Only Physics converts a distance and closing speed into a phase.

`packages/compiler/src/modelSweep.test.ts#a hull far from its own origin is met by its shape, not by a box about that origin` distinguishes two hull offsets. `packages/compiler/src/modelSweep.test.ts#a turning rod meets a ball at the third of the way where it touches, and never later` bounds the first phase from a known contact. Product-driven boxes also reach this path because an endpoint box interval cannot enclose their motion.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. `advanceSweep` requests invariant cores for distinct pending parts and defers changing ones to the current pose. Count preparations for exact-only and mixed pairs.
- Shape construction: Reviewed and applied. [prepareSeparationCore](../../src/internal/shape-separation/prepareSeparationCore.ts) uses original hull data, box corners or rounded lower-dimensional cores. No drawing tessellation is requested. Compare vertex and face counts with fresh cores.
- Spatial queries: Reviewed and applied. [advanceSweep](../../../physics/src/internal/model-sweep/advanceSweep.ts) uses the enclosing core ball, centre norm and placement-to-pivot offset on both paths. Triangle inequality bounds the rotated centre without a world-space vertex subtraction. The rotating rod control above compares with an analytic contact at one third.
- Coupling: Reviewed and applied. The core retains its rest geometry while `prepareModelCores` composes the posed transform and inverse rest frame. The same placement serves each solid in the part.
- Numerical decisions: Reviewed and applied. [separateCores](../../src/internal/shape-separation/separateCores.ts) delivers directed bounds when certified and otherwise supplies the lower and upper errors. The reader requests refinement for a straddling polyhedral interval and uses the bounds on opposite sides of the decision.
- Approximation: Reviewed and applied. The local core preserves its source geometry. The common-origin control exercises a cube against a ball in both directions. The separate placement allowance widens the gap at the consumer. An unproved interval that cannot advance yields the original obstacle's uncertainty finding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[prepareModelCores](../../src/internal/model-runtime/prepareModelCores.ts) shares inverse rest frames and [prepareShapeReads](../../src/internal/model-runtime/prepareShapeReads.ts) across static and moving questions on the same reader. Each core list is keyed by part and solid array identity. A changed pose reuses the local core and supplies a new placement. A replacement array selects its own cores. [advanceSweep](../../../physics/src/internal/model-sweep/advanceSweep.ts) shares a placed list per part in the current scene and creates a workspace for changed geometry. `packages/physics/src/services/AutoMoviePhysicsModelSweep.test.ts#a slider shares its start and contact placements across simultaneous sphere hits` requires two placed lists for two or four simultaneous contacts, compared with two per individual sweep. This counts placements separately from the underlying core builds.

- satisfied: true
