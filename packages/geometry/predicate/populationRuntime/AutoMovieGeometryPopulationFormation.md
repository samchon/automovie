# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.compileFormationStageMarks

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`compileFormationStageMarks` delegates through `gatherPopulations` to `src/internal/population-formation/compileFormationStageMarks.ts#compileFormationStageMarks`, turning chronological level-stage mark sets into sparse member-motion cues for named slots in the design's local frame. It handles every admitted design/set list, reports overlapping, repeated, promoted, out-of-range and unknown marks as findings, and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only fresh member cue records in set and mark order plus ordered findings are produced.
- Shape construction: No geometry is constructed; design slots, layout marks and local coordinates define target states.
- Spatial queries: Marks resolve to destinations using the fixed design layout/spacing and design axes; no global spatial search is run.
- Coupling: Slot identity, set start times and root placement are coupled into cues so destination positions match the unit frame.
- Numerical decisions: Times and coordinates use binary64 arithmetic in design units; set conflicts clamp or omit marks as documented and are reported.
- Approximation: Marks describe exact destinations when fixed layout/spacing are used; no hidden interpolation approximation beyond authored cues is added.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call compiles fresh cue records without retaining a cache; repeated equal inputs produce identical ordered cues and findings.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareComposeFormationHeroTransform

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareComposeFormationHeroTransform` delegates to `src/internal/population-formation/prepareComposeFormationHeroTransform.ts#prepareComposeFormationHeroTransform`, composing one promoted hero's authored transform with formation placement and sampled motion. The returned closure follows the documented exact translation/rotation law for every admitted base, anchor, source and motion state and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the composed hero world transform is produced.
- Shape construction: No shape is constructed; the slot transform is transformed by the sampled formation motion.
- Spatial queries: No spatial query is performed; translation uses slot position through the formation transform plus authored offset.
- Coupling: Base slot, anchor, facing, authored displacement and motion state are coupled in the returned closure so translation and rotation stay consistent.
- Numerical decisions: Rotation composes yaw of facing offset then tilt after authored rotation; translation adds authored world-axis displacement in binary64.
- Approximation: No approximation is introduced; the composition is the exact stated algebraic law.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepared base, anchor and facing are captured once per call and reused across motion samples; no global cache is used.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareComposeFormationHeroTransforms

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareComposeFormationHeroTransforms` delegates to `src/internal/population-formation/prepareComposeFormationHeroTransforms.ts#prepareComposeFormationHeroTransforms`, composing several heroes by the same law with one shared formation turn per sampled state. It handles every admitted base list and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the per-state reader mapping hero index and authored transform to a composed world transform is produced.
- Shape construction: Base hero transforms and anchor/facing are prepared once; each state derives a shared formation transform.
- Spatial queries: No spatial query is performed; hero transforms compose through the shared formation state.
- Coupling: Shared sampled motion is coupled across all heroes in one state so every hero turns with the same formation.
- Numerical decisions: Composition follows the exact hero law (yaw then tilt on authored rotation, world-axis offset) in binary64.
- Approximation: No approximation beyond the stated composition law.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Bases and anchor are prepared once and reused across motion states, with the shared formation turn computed once per state; no hidden cache exists.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareFormationMotionSegments

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareFormationMotionSegments` delegates to `src/internal/population-formation/prepareFormationMotionSegments.ts#prepareFormationMotionSegments`, cutting one unit's cue sequence over `[0, time]` into cadence segments of ground travel and turn from the same progress law used by sampling. It serves every admitted motion list and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the cadence segment reader and prepared fold support are produced.
- Shape construction: No geometry is constructed; intervals derive from cue starts, ends and eased progress.
- Spatial queries: Ground travel uses straight-line XZ displacement scaled by progress; turn is reported separately from travel.
- Coupling: Easing shared with `prepareSampleFormationMotion` couples cadence displacement to sampler placement, while gaps contribute seconds and no distance.
- Numerical decisions: Cue ordering is by start with input order kept on ties; negative time yields no segments; binary64 progress evaluates the shared easing.
- Approximation: Each cue's ground is modeled as its straight-line displacement scaled by common easing; turning contribution is separate as documented.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader precomputes completed segments once and reuses them across time queries and folds; callers can fold in one pass with `prepareFold`, and no global cache exists.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.IFormationCadenceReader.prepareFold

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IFormationCadenceReader.prepareFold` declares preparing a fold over its cadence segments with completed segments folded once in preparation, implemented by `src/internal/population-formation/prepareFormationMotionSegments.ts#prepareFormationMotionSegments`. It handles every admitted fold start/adder and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the time-to-folded-value closure is produced, with completed prefix already combined.
- Shape construction: No shape is constructed; fold accumulates segment records.
- Spatial queries: No spatial query is performed.
- Coupling: Completed segments are coupled to the caller's `start` and `add` so later time queries fold only the suffix.
- Numerical decisions: Segment folding uses the caller's exact value transition and prepared time boundaries.
- Approximation: No approximation; fold reproduces the sequential fold of the segment list.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The completed prefix is folded once at preparation and reused by every time query of the returned closure; no global cache exists.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.formationGroundRelief

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`formationGroundRelief` delegates to `src/internal/population-formation/formationGroundRelief.ts#formationGroundRelief`, returning how far terrain under a point rises above terrain under the formation anchor in metres, or zero without declared terrain or when either sample has no ground. It applies to every admitted formation/point and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the relative ground rise in metres is produced.
- Shape construction: No shape is constructed; ground height rules are read at the point and the current anchor.
- Spatial queries: Each call samples the current formation's ground rule at exactly the anchor and point positions.
- Coupling: Anchor ground and point ground are subtracted together so the result is a relative relief rather than absolute height.
- Numerical decisions: Heights come from the terrain rule in binary64 and subtract directly; missing ground returns exact zero.
- Approximation: Relief follows the formation's declared ground rule at sampled positions; no interpolation beyond that rule is added.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation reads the formation's current `anchor` and `ground` on every call without caching, so edits between calls are observed immediately.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.formationSlotPosition

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`formationSlotPosition` delegates to `src/internal/population-formation/formationSlotPosition.ts#formationSlotPosition`, placing one member at rest in world space by layout dressing, block/facing turn, optional reform blend, heading and terrain relief. It handles every admitted slot and reform, refuses unknown slots and out-of-range indices with RangeError, and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the member's rest world position is produced.
- Shape construction: No shape is constructed; slot local point is derived from layout/blocks and dressed by the layout.
- Spatial queries: Heading rotation and ground relief sample the formation's declared terrain at the member and anchor positions.
- Coupling: Reform progress couples previous and target local points before heading/terrain so completed reforms match target placement; blocks turn by block facing.
- Numerical decisions: Blends, rotations and relief use binary64 arithmetic; invalid slot/index throws RangeError instead of extrapolating.
- Approximation: Reform motion is a linear blend of the two local positions by progress as documented.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function recomputes from the supplied formation and reform per call without retained cache, so edits to formation or terrain are reflected.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareFormationSlotPosition

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareFormationSlotPosition` delegates to `src/internal/population-formation/prepareFormationSlotPosition.ts#prepareFormationSlotPosition`, preparing fixed terrain and heading data so each slot position call resolves its rest position. It applies to every admitted design and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the prepared slot-position reader is produced.
- Shape construction: Layouts, block frames, headings and fixed ground cache data are prepared once per slot context; returned positions are the same world points as `formationSlotPosition`.
- Spatial queries: Ground relief reads the declared terrain at prepared member/anchor positions; unchanged terrain need not be re-queried.
- Coupling: Prepared dressing/facing/terrain are coupled per formation so reform blending uses the same target layout data.
- Numerical decisions: Rotation, blend and relief arithmetic match the direct slot-position law in binary64.
- Approximation: Same linear reform blend as direct placement; no extra approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The closure retains prepared fixed terrain and heading per formation and reuses them across repeated slot queries; no global cache is used.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareFormationSlotRotation

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareFormationSlotRotation` delegates to `src/internal/population-formation/prepareFormationSlotRotation.ts#prepareFormationSlotRotation`, preparing a reader of member orientation at a world point: up lies between vertical and ground normal by lean while front keeps heading. It covers every admitted facing/lean/ground and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the world rotation quaternion at the given point is produced.
- Shape construction: Heading and lean are captured once; reading uses the ground normal at the point to tilt the up axis.
- Spatial queries: One ground sample yields the surface normal; upright is kept where ground has no normal.
- Coupling: Heading quaternion, lean share and ground normal are coupled so the up tilt preserves the unit heading front.
- Numerical decisions: Axis-angle/quaternion construction uses binary64 rotation helpers; no-normal ground returns the upright heading rotation.
- Approximation: The lean law linearly blends between vertical and ground normal as documented; no other approximation is added.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepared facing, lean and ground reference are reused across point reads; no hidden cache exists.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.preparePlaceFormationSlot

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`preparePlaceFormationSlot` delegates to `src/internal/population-formation/preparePlaceFormationSlot.ts#preparePlaceFormationSlot`, preparing the single composition of a unit cue and one member cue into a slot placement for anchor/baseFacing. It serves all consumers requesting the composition and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the prepared unit-to-member-to-placement composition closure is produced.
- Shape construction: Anchor and base facing are captured; member offsets are transformed into the unit frame on demand.
- Spatial queries: No spatial query is performed; placement composes translation and heading offsets directly.
- Coupling: Unit placement and member offset/turn are coupled in one composition so every consumer agrees on member placement.
- Numerical decisions: Composition uses the shared binary64 rotation/translation helpers; local offset rotation matches the documented heading law.
- Approximation: No approximation is introduced; composition is algebraic.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The anchor and base facing are prepared once and reused for every unit state; no module-level cache exists.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareRotateFormationLocalOffset

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareRotateFormationLocalOffset` delegates to `src/internal/population-formation/prepareRotateFormationLocalOffset.ts#prepareRotateFormationLocalOffset`, turning a unit-local displacement into the frame a unit's members are placed in for a heading in degrees. It serves every admitted heading and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the rotated offset function is produced.
- Shape construction: The heading rotation is prepared once; offsets are rotated directly in XZ with Y preserved.
- Spatial queries: No spatial query is performed.
- Coupling: Heading law is shared with unit placement so offset rotation matches interior rotation.
- Numerical decisions: Degree-to-radian conversion and cos/sin use binary64; nonfinite products propagate for caller-premise violations.
- Approximation: No approximation beyond binary64 trig evaluation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepared sine/cosine constants are reused across all offset calls with no hidden cache; equal heading and offset reproduce the rotated vector.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareTransformFormationBounds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareTransformFormationBounds` delegates to `src/internal/population-formation/prepareTransformFormationBounds.ts#prepareTransformFormationBounds`, bounding all eight transformed corners of a formation box under a sampled motion state. It applies to every admitted bounds/anchor/facing input and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the transformed axis-aligned world bounds are produced.
- Shape construction: The eight box corners are enumerated and transformed by the formation point law; the resulting extrema define the box.
- Spatial queries: No spatial query is performed; transform applies the prepared formation state to each corner.
- Coupling: Corner transformation shares `prepareTransformFormationPoint` so bounds corners equal transformed points.
- Numerical decisions: Corner coordinates and extrema use binary64 arithmetic; no tolerance is applied.
- Approximation: Axis-aligned world bounds of the transformed box are computed exactly from the transformed corners.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepared corner offsets/anchor/facing are captured once and reused per motion state; no global cache exists.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareTransformFormationPoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareTransformFormationPoint` delegates to `src/internal/population-formation/prepareTransformFormationPoint.ts#prepareTransformFormationPoint`, applying one sampled formation state to a designed world-space point about an anchor with base facing. It serves every admitted point/state and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the transformed world point is produced.
- Shape construction: The anchor-relative point and base heading are captured once; translation, spacing scale and turn compose per state.
- Spatial queries: No spatial query is performed.
- Coupling: Rotation and scaling around the anchor are coupled to translation so the designed point moves with the unit.
- Numerical decisions: Composition uses binary64 rotation/scale arithmetic; no epsilon is introduced.
- Approximation: No approximation is used in the formation transform law.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepared anchor-relative geometry and facing are reused across motion states; no hidden cache exists.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareTransformFormationPoints

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareTransformFormationPoints` delegates to `src/internal/population-formation/prepareTransformFormationPoints.ts#prepareTransformFormationPoints`, preparing one shared formation frame per moment for transforming many points. It accepts every admitted anchor/facing and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the point-transform reader for a shared formation frame is produced.
- Shape construction: The anchor and base facing define one reusable frame per sampled motion state; points are transformed in that frame.
- Spatial queries: No spatial query is performed.
- Coupling: Shared formation frame is computed once per state and reused for all points, coupling point results to one state.
- Numerical decisions: Same binary64 anchor/rotation/scale law as `prepareTransformFormationPoint`.
- Approximation: No approximation is introduced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The per-state frame is computed once and reused across points within the call; no global cache is kept.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.IFormationSlots.rest

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IFormationSlots.rest` declares reading a slot's resting world position under an optional reform, implemented through the slot reader prepared by `src/internal/population-formation/prepareSampleFormationMotion.ts#prepareSampleFormationMotion` and the shared `formationSlotPosition` law. It handles every admitted slot and reform and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the resting world point for the slot is produced.
- Shape construction: The design layout and slot dressing are prepared once; the rest point follows the slot position law.
- Spatial queries: Terrain relief samples the declared ground at member/anchor positions as in direct slot placement.
- Coupling: Design layout, reform progress and terrain relief are coupled so rest matches `formationSlotPosition` under the same reform.
- Numerical decisions: Placement uses binary64 rotation/scale/relief arithmetic; unknown slots follow the building contract's refusal.
- Approximation: Reform blending is linear by progress as documented.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared design layout data are reused across rest calls; reform inputs are applied per call and no global cache exists.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.IFormationSlots.room

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IFormationSlots.room` declares counting how many members have a place of their own in a layout under the design's prepared outlines, routes and regions, implemented by the slot reader in `src/internal/population-formation/prepareSampleFormationMotion.ts#prepareSampleFormationMotion`. It serves every admitted layout and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the count of placed members for the layout is produced.
- Shape construction: Layout outlines, routes and regions are prepared once and used to place/count slots; no new geometry is constructed.
- Spatial queries: Slot placement tests footprints/routes/regions to decide whether each member has its own place.
- Coupling: Layout geometry and slot placement rules are coupled so room count agrees with member placement.
- Numerical decisions: Placement membership uses the prepared layout/region tests in binary64; grid without outline continues past its count as documented.
- Approximation: Count follows prepared layout outlines/routes/regions; grid layouts without outline fall back to the declared grid continuation rule.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepared layout outlines/routes/regions are shared across room queries for that design and reused without rebuilding; no hidden cache exists.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.IFormationSlots.prepareMember

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IFormationSlots.prepareMember` declares preparing one member's arrangement position reader from its slot and rest position, implemented by the slot reader preparation from `src/internal/population-formation/prepareSampleFormationMotion.ts#prepareSampleFormationMotion`. It serves every admitted slot/rest pair and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the member reader (arrangement position and stand) is produced.
- Shape construction: The member's slot layout and resting frame are captured once; arrangement samples transform the rest/local placement.
- Spatial queries: Ground hit is queried in `stand` at the computed arrangement position; no global search is performed at preparation.
- Coupling: Rest point, slot identity and layout arrangement data are coupled so member position agrees with slot placement.
- Numerical decisions: Transform composition uses binary64 slot placement arithmetic.
- Approximation: Member position uses the authored layout/reform arrangement blend without extra fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepared slot layout data is reused by the returned member reader across arrangement samples; no hidden cache exists.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.IFormationMotionReader.variation

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IFormationMotionReader.variation` declares bounding the unit's change over `[start, end]` from cues themselves (translation, turn, lateral/depth scale and rearranges), implemented by `src/internal/population-formation/prepareSampleFormationMotion.ts#prepareSampleFormationMotion`. It returns null for constant spans and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only translation/turn/scale variation totals and rearrange flag, or null, are produced.
- Shape construction: No shape is constructed; cue intervals and authored values are bounded analytically.
- Spatial queries: No spatial query is performed.
- Coupling: Cue overlap counting and layout-change detection are coupled so variation follows the unit's actual authored motion including jumps.
- Numerical decisions: Translation lengths, angle sums and scale deltas use binary64 from cue endpoints and overlaps; constant state returns null.
- Approximation: Variation is the most the authored cues can change over the span (cues overlapping count whole), a conservative bound rather than a sampled estimate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared cue ordering is reused and only the requested span's cues are inspected; no retained cache across calls is added.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.IFormationMotionReader.prepareSlots

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IFormationMotionReader.prepareSlots` declares preparing members' slot readers for a designed placement, implemented by `src/internal/population-formation/prepareSampleFormationMotion.ts#prepareSampleFormationMotion`. It handles every admitted placement and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the `IFormationSlots` reader with rest/room/prepareMember queries is produced.
- Shape construction: Slot layouts, outlines, routes and regions from the design are prepared once for member placement; no body shape is built.
- Spatial queries: Slot placement uses the design's layout placement/room rules rather than global search beyond declared layout outlines/routes/regions.
- Coupling: The reader couples the unit's prepared movement with designed layout placement so arrangement samples and member positions agree.
- Numerical decisions: Member rest and arrangement positions use binary64 interpolated placement through the shared slot law.
- Approximation: Slot positions follow the authored design layout and reform arrangement samples; no extra fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepared unit motion and designed layout data are reused by the returned slot readers; each member reader is prepared on demand for its slot, and no global cache exists.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareSampleFormationSlotMotion

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSampleFormationSlotMotion` delegates to `src/internal/population-formation/prepareSampleFormationSlotMotion.ts#prepareSampleFormationSlotMotion`, sampling one slot's own state at a time with identity before its first cue, interpolation inside cues and exact retained end states for position/heading while presence switches at cue ends. It handles every admitted slot cue list and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the per-slot state sampler closure is produced.
- Shape construction: No geometry is constructed; matching slot cues are selected once and sorted by start and code-unit id.
- Spatial queries: No spatial query is performed; state mixing reads cue fields directly.
- Coupling: Unit-level retention semantics couple cue selection to exact post-end state, with `present` held at `from.present` inside cues and `to.present` afterward.
- Numerical decisions: Times and offsets use binary64; presence is boolean and never interpolated.
- Approximation: Field interpolation uses the cue's authored progress law; retained states alias inputs read-only as documented.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

All supplied cues are scanned and matching ones prepared once in the closure and reused across reads; no global cache exists.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.IFormationMemberReader.stand

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IFormationMemberReader.stand` declares reading a member's world position together with the turn from its resting lean at an arrangement sample, implemented by member reader preparation in `src/internal/population-formation/prepareSampleFormationMotion.ts#prepareSampleFormationMotion`. It handles every admitted sample and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the member position and optional lean-turn quaternion are produced.
- Shape construction: No shape is constructed; position comes from the arrangement placement and lean from the ground normal.
- Spatial queries: Ground height/normal is sampled at the member's world position for the selected arrangement.
- Coupling: Arrangement position and ground normal are coupled in one read so position and turn correspond to the same ground hit.
- Numerical decisions: Placement and rotation use binary64 geometry; unchanged lean returns null turn.
- Approximation: Member position interpolates the authored reform arrangement and lean law; no extra approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepared arrangement placement and resting lean data are reused across reads; the reader retains per-slot prepared data and no global cache.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.IFormationSlotReader.variation

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IFormationSlotReader.variation` declares bounding a member's own state change over `[start, end]` in offset, turn and presence switches, implemented by `src/internal/population-formation/prepareSampleFormationSlotMotion.ts#prepareSampleFormationSlotMotion`. It returns null for constant spans and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the member offset/turn variation and presence-switch flag, or null, are produced.
- Shape construction: No shape is constructed; cue endpoint values bound the member's own state.
- Spatial queries: No spatial query is performed.
- Coupling: Cue selection, presence transition boundaries and state values are coupled so measured variety follows the slot's actual cues.
- Numerical decisions: Offsets and angles use binary64 endpoint arithmetic; presence switching is discrete.
- Approximation: Variation is the conservative maximum over overlapping authored cues rather than a sampled estimate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepared slot cue selection is reused for span queries; no result is cached across calls.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareSampleFormationSlotMotions

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IFormationMotionReader.prepareSlots` declares preparing members' slot readers for a designed placement, implemented by `src/internal/population-formation/prepareSampleFormationMotion.ts#prepareSampleFormationMotion`. It handles every admitted placement and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the `IFormationSlots` reader with rest/room/prepareMember queries is produced.
- Shape construction: Slot layouts, outlines, routes and regions from the design are prepared once for member placement; no body shape is built.
- Spatial queries: Slot placement uses the design's layout placement/room rules rather than global search beyond declared layout outlines/routes/regions.
- Coupling: The reader couples the unit's prepared movement with designed layout placement so arrangement samples and member positions agree.
- Numerical decisions: Member rest and arrangement positions use binary64 interpolated placement through the shared slot law.
- Approximation: Slot positions follow the authored design layout and reform arrangement samples; no extra fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepared unit motion and designed layout data are reused by the returned slot readers; each member reader is prepared on demand for its slot, and no global cache exists.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.IFormationMotionReader.sample

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IFormationMotionReader.sample` declares returning the sampled unit motion together with its selected layout arrangement at a second, implemented by `src/internal/population-formation/prepareSampleFormationMotion.ts#prepareSampleFormationMotion`. It handles every admitted second and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the motion state and arrangement progress/index at the time are produced.
- Shape construction: No shape is constructed; state fields interpolate retained authored cues.
- Spatial queries: No spatial query is performed.
- Coupling: Cue selection, layout pairing and progress retention are coupled so `sample` matches the plain sampler call at the same time.
- Numerical decisions: Interpolation progress and time boundaries use binary64 with the sampler's exact retention rules.
- Approximation: Cue interpolation follows the authored easing; no extra approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Sampling reuses the prepared cue order and layout pair tables from the reader; no per-sample rebuild or hidden cache exists.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareSampleFormationMotion

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSampleFormationSlotMotions` delegates to `src/internal/population-formation/prepareSampleFormationSlotMotions.ts#prepareSampleFormationSlotMotions`, preparing slot readers for a selected list while sharing each cue's interpolation across selected slots and keeping ordered holds. It covers every admitted slot list and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the per-slot reader map for the selected slots is produced.
- Shape construction: No geometry is constructed; selected slot cues are grouped and shared interpolation plans prepared.
- Spatial queries: No spatial query is performed; reads evaluate slot states by time.
- Coupling: Shared cue interpolation couples selected slots to one evaluation while each slot keeps its own ordered holds; unselected slots read identity.
- Numerical decisions: Times and state values use binary64 with the same retention and presence boundary rules as single-slot sampling.
- Approximation: Interpolation follows the authored cue progress laws without additional approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The cue scan and shared plans are built once for the preparation and reused by all returned readers; no hidden cache exists.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.selectFormationLod

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`selectFormationLod` delegates to `src/internal/population-formation/selectFormationLod.ts#selectFormationLod`, choosing the first level whose `minimumPixels` the member reaches (last if none), with a deadband preserving the previous level near boundaries. It handles every admitted level list/member size input and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the selected level reference and its selection outcome are produced.
- Shape construction: No shape is constructed; projected member pixel size drives the choice.
- Spatial queries: No query is performed; size comparison acts on the supplied projected size and level thresholds.
- Coupling: Previous level and deadband are coupled to threshold checks so jitter near boundaries cannot thrash levels.
- Numerical decisions: Pixel-size comparisons use binary64 thresholds with the documented inclusive first-level reach and deadband window.
- Approximation: The returned level aliases the caller's list; deadband intentionally delays switching within the stated band.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function reads the supplied list and previous selection directly with no cache or mutation; returned levels alias caller objects as documented.

- satisfied: true
