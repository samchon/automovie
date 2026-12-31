# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.compileFormationStageMarks

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[compileFormationStageMarks](../../src/internal/population-formation/compileFormationStageMarks.ts) converts absolute lateral and depth marks to member offsets in the designed frame. `gatherPopulations` collects distinct path and message pairs in encounter order alongside playable cues. Shot admission owns duration and clearance. A mark on a slot that a hero replaces for the whole shot is refused. A slot with a timed hero takes marks, because the crowd shows it outside that time.

The quarter-turned ensemble case in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) covers successive destinations and invalid sets. `src/internal/population-formation/compileFormationStageMarks.test.ts#moves the slot of a hero that stands for a part of the shot alone` covers a timed hero, and the refusal case beside it covers a hero of the whole shot.

The demand comes from the `marks` of a crowd in an [IAutoMovieScene](../../../interface/src/scene/IAutoMovieScene.ts). Film's [compileScenePopulations](../../../film/src/internal/populations/compileScenePopulations.ts) compiles the sheet once against the record of its crowd, reports each finding at the mark in the scene and adds the cues to those of single members. Render's [prepareFilmPopulations](../../../render/src/internal/production-scheduling/prepareFilmPopulations.ts) plays them. The law reads slots and offsets alone, so it serves a unit in rows and a crowd at named seats alike.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L703) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#A quarter-turned ensemble holds the correct individual marks through multiple sets`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Defer placement until a mark survives range, duplicate and hero checks. An empty sheet skips the hero table. No meshes or mass totals enter a cue.
- Shape construction: Block transforms and layout samples supply coordinates. [gridPlaces](../../src/internal/population-formation/gridPlaces.ts) bounds the candidate rows using [beyondPlanarPad](../../src/internal/planar-outline/beyondPlanarPad.ts) before checking outline membership. No surface is constructed for a mark.
- Spatial queries: [prepareDesignedPoint](../../src/internal/population-formation/prepareDesignedPoint.ts) requests local XZ only. [prepareLocalPopulationPoint](../../src/internal/population-formation/prepareLocalPopulationPoint.ts) skips both world relief and the scatter height rule. Spacing still uses each generated three-dimensional point.
- Coupling: Carry each slot’s preceding target and fixed origin across sets. Clamp an overlapping start to the previous end, rename repeated IDs and omit intervals with no positive remainder. Continue reporting independent interval and mark findings, including missing local positions. Invalid sets never update member targets.
- Numerical decisions: Slot membership and chronological comparisons use the supplied numbers. There is no new geometric sign decision in the mark compiler.
- Approximation: Subtract the designed XZ position once per destination. No interpolation of marks or inferred foot trajectory enters compilation.

`slots` receives the origin with the first accepted mark, and later marks take it from there. A slot without a place receives none, so each of its marks asks again. An offset is one subtraction. Adding the origin back in the designed frame returns the mark within half a rounding step of the offset plus half a step of the sum, on each axis. The turn into the world adds its own rounding.

For M accepted marks on D distinct slots, the `slots` map gives D origin reads against M for placement per mark. `src/internal/population-formation/compileFormationStageMarks.test.ts#reads the place of a slot once however many sets name it, and reaches each mark` counts both on one sheet of three sets over 4 and 8 slots. It compares every ID and end state with marks compiled apart, and each reached mark with the declared place plus the offset inside the bound above. The hand-written cue records and the refused sheets in the same file fix the start states and the errors. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The first playable mark prepares one designed reader, and every later mark reads it. The `slots` map keeps one origin and the last target per accepted slot, so a slot is placed once however many sets name it. [prepareBlockSlots](../../src/internal/population-formation/prepareBlockSlots.ts) builds a block reader on its first use.

All of it is local to the call. An edited or undone sheet therefore starts with an empty history and is a fresh calculation. No shape is built, so neither appearance nor mass can cause a rebuild. The public edit and undo case changes a lateral mark. [compileFormationStageMarks.test.ts](../../src/internal/population-formation/compileFormationStageMarks.test.ts) counts the reads of distinct slots and checks that a block without a mark is never laid out.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareComposeFormationHeroTransform

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareComposeFormationHeroTransform](../../src/internal/population-formation/prepareComposeFormationHeroTransform.ts) places one promoted hero. The inputs are the resting transform of its slot, the anchor and heading of the unit, the present transform of its node and a sampled state of the unit. The result is the world transform of the node at that state. The sampled formation moves the base slot. The node contributes its world displacement, rotation and scale.

The result needs one turned frame, one point and one quaternion product, and the operation computes no more. It delegates to [prepareComposeFormationHeroTransforms](../../src/internal/population-formation/prepareComposeFormationHeroTransforms.ts), so one hero and several follow one law.

This is a rigid composition of given transforms in binary64, which belongs to Geometry. The state is already sampled, so no motion is compiled. The time in which a hero stands, its visibility and its object stay with the drawing side. The law reads no layout, actor or model, and any base, heading, scale and tilt take the same path.

The unrelated-layout composition case in [AutoMovieGeometryPopulationPublic.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts) exercises the displaced hero.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L136) is `src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#formationGroundRelief, slot position/rotation, hero composition, cadence segments, and slot motions hold across unrelated layouts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Prepare the base point and yaw axis once. The sampled transform needs neither model construction nor mass.
- Shape construction: Only translation, quaternion and scale fields are emitted. No face or join is generated.
- Spatial queries: The caller names the hero. No spatial search selects one.
- Coupling: Add each source-minus-base coordinate after moving the slot. Multiply tilt after unit yaw and then apply that combined turn to the source rotation. Copy the scale for the output owner.
- Numerical decisions: Keep subtraction before addition to preserve world-axis displacement. `prepareFormationTurn` uses the shared Y axis. No sign predicates are required.
- Approximation: Use the supplied transform at the sample time. Check translation against the base extent and full orientation including twist. No time fit is introduced.

When the source equals the base, each source-minus-base term is exactly zero, so the hero takes the moved slot with no further rounding. Each state costs one frame turn, one unit yaw and one multiplication by the source rotation, plus one more under tilt.

Across F frames the prepared hero converts its base once instead of F times. A frame turn reduces its angle once and a yaw twice above 45 degrees, so F states need at most 3F + 1 reductions against 4F with a fresh reader. `src/internal/population-formation/prepareComposeFormationHeroTransform.test.ts#turns its base back once for all states` counts both for 8 and 16 states and requires equal transforms. The other cases there place a turned, leaning, displaced and scaled hero by hand. [prepareComposeFormationHeroTransforms.test.ts](../../src/internal/population-formation/prepareComposeFormationHeroTransforms.test.ts) adds tilt and unequal spacing through the same source. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The closure owns the local base point, a copy of the base translation, the anchor frame and the yaw reader. Every later state or source reads them without converting the base again. A caller with several heroes shares the turned frame through the grouped form.

Nothing outlives the closure. A changed base, anchor or heading needs a new reader, which is the fresh calculation, and an undo builds the first one again from equal inputs. No shape is built.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareComposeFormationHeroTransforms

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareComposeFormationHeroTransforms](../../src/internal/population-formation/prepareComposeFormationHeroTransforms.ts) places the promoted heroes of one population at a sampled state. Render’s [preparePopulationHeroes](../../../render/src/internal/formation-instancing/preparePopulationHeroes.ts) supplies the slot transforms of the record, the anchor and the heading once. It asks for one state per picture and reads each hero by its index with the current transform of its node.

The operation reads transforms alone and knows no model, actor or layout, so any population with heroes uses it unchanged. The composition is a static transform of a sampled state and belongs to Geometry. Render keeps the interval in which a hero stands, its visibility and its object.

[prepareComposeFormationHeroTransforms.test.ts](../../src/internal/population-formation/prepareComposeFormationHeroTransforms.test.ts) calls the grouped form with several heroes, and [prepareComposeFormationHeroTransform.test.ts](../../src/internal/population-formation/prepareComposeFormationHeroTransform.test.ts) reaches the same source through the form for one hero.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Convert each base point and prepare the yaw axis once. Render asks for no state while no hero stands. No model or mass is requested.
- Shape construction: Only translation, quaternion and scale fields are emitted. No face or join is generated.
- Spatial queries: An index names the hero. No spatial search selects one.
- Coupling: One heading, tilt and pivot serve all heroes of a state. Each hero adds its own source-minus-base displacement after its slot has moved.
- Numerical decisions: Keep subtraction before addition to preserve world-axis displacement. No sign predicates are required.
- Approximation: Use the supplied state and transforms directly. Check translation against the base extent and full orientation including twist.

The frame and the turn are made in the function of the state, outside the function of the hero. Render makes the state at the first standing hero of a picture and keeps it for the others. A hero adds one point transform and one quaternion multiplication, and no sine or cosine.

H heroes over F pictures need at most F frame turns and F quaternion turns against H × F of each with one reader per hero. The bound separates the two for H of two or more. `src/internal/population-formation/prepareComposeFormationHeroTransforms.test.ts#turns its frame once for each state, however many heroes stand in it` counts the angle reductions of both for 4 and 8 heroes and requires equal transforms. `#carries several heroes with a turning, spreading and rolling unit` in that file compares two heroes with places and axes worked out by hand under tilt, unequal spacing and a base heading of 90 degrees. `#puts a hero that has not left its base exactly where its slot goes` requires the bits of the moved slot. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Preparation keeps the local point and a copy of the resting translation of every base. A state keeps its turned frame and rotation, and each hero of that state reads them. Render previously prepared the same turn once per hero and picture. It now asks for a state at most once per picture.

A state is released with the picture, and no table survives the preparation. Changed bases, anchor or heading need a new preparation, so an edit and its undo are fresh calculations. No shape is built.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareFormationMotionSegments

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareFormationMotionSegments](../../src/internal/population-formation/prepareFormationMotionSegments.ts) converts matching cues to horizontal distance, unsigned turn and elapsed seconds. Render’s [buildPopulation](../../../render/src/internal/formation-instancing/buildPopulation.ts) prepares it once and gives it to the cadence of every distinct cycle, each with its own stride and radius. Stable start order preserves the input order of ties.

The reader takes no model, stride or gait, so cycles of any figure share it. It reads declared cues and compiles no motion.

The cadence-order case in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) contrasts tied starts with pose order and covers gaps and the five easing laws.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L915) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#formation controls distinguish cadence order from pose order, gaps and overlaps`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Prepare only matching cues. A fully covered cue retains its motion with zero elapsed time and skips distance, turn and easing preparation. No shapes or mass enter the prefix.
- Shape construction: Intervals carry scalar measures. No curve tessellation or face generation is requested.
- Spatial queries: Lookup uses ordered times. No geometric pruning or witness is involved.
- Coupling: Each cue begins contributing at the greater of its start and previous coverage. Complete the previous motion through gaps. Later cues already started during a partial interval still emit zero-duration entries in order.
- Numerical decisions: Search the monotone pair of conditions start strictly before t and coverage through t. This distinguishes a zero-duration cue at its start from a completed positive interval. There is no geometric predicate.
- Approximation: Use the same `prepareFormationCueRatio` as the pose sampler. Subtract eased progress at the effective start and force completion to one. Jumps between cues add no travel.

The starts are sorted and `closed` is a running maximum, so both conditions of the search hold for a prefix of the cues and the midpoint search finds its end. The effective start of each cue is the end of the coverage before it. No instant therefore counts twice, and a covered cue adds nothing.

For C matches store at most 2C intervals, since each cue adds at most one gap and one interval. A read searches at most floor(log2 C) + 1 midpoints, copies the requested prefix and evaluates at most one partial easing, even when intervals overlap. A traversal reevaluates earlier intervals.

[prepareFormationMotionSegments.test.ts](../../src/internal/population-formation/prepareFormationMotionSegments.test.ts) holds the control. `#lists the intervals in the order of the clock` compares every interval with a walk made by hand over nested, overlapping, coincident and empty cues. `#searches the cues by halves and folds a late second with one addition` counts the setup intervals and the midpoints for 16 and 32 cues, where a scan visits every cue. The single evaluation of a partial easing has no counter at a boundary and follows from the source. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One preparation sorts the cues and measures each interval. Every seek and every `prepareFold` reads that prefix, and no cue is read again. A list probe copies each completed record, so an edited result cannot change later seeks or folds.

The prefix belongs to one reader and is released with it. A change of timing, motion, endpoint or easing needs a new reader, so an edit and its undo are fresh calculations. No shape is built. A public case compares a second preparation with the first one. The overlapping cues of [prepareFormationMotionSegments.test.ts](../../src/internal/population-formation/prepareFormationMotionSegments.test.ts) are asked at six seconds of one reader, and each answer must match its own list.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.IFormationCadenceReader.prepareFold

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The nested `prepareFold` in [prepareFormationMotionSegments](../../src/internal/population-formation/prepareFormationMotionSegments.ts) accepts an initial value and a pure accumulator. Render’s [prepareApplyFormationClipCadence](../../../render/src/internal/formation-instancing/prepareApplyFormationClipCadence.ts) supplies `prepareFormationMotionSegment`, which also observes motion changes on zero-distance entries.

The value and the accumulator belong to the caller, so each cycle folds its own stride and period over the same intervals. The fold knows neither.

[AutoMovieGeometryPopulationPublic.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts) counts additions for 16 and 32 cues. The cadence-order case in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) includes a nested cue.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L915) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#formation controls distinguish cadence order from pose order, gaps and overlaps`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Fold each stored interval once and query a prefix value directly. No cadence list, mesh or mass aggregation is needed per folded read.
- Shape construction: The callback receives interval records. Geometry introduces no surface or topology.
- Spatial queries: The binary search indexes completed times, so bounds on spatial node visits do not apply.
- Coupling: An arbitrary accumulator can depend on every ordered motion transition. Apply the incomplete cue first, then each later started cue covered by it. A partial gap needs just the held motion.
- Numerical decisions: Strict starts and inclusive ends preserve order at shared boundaries. No associativity, subtraction of accumulated totals or geometric predicate is assumed.
- Approximation: Keep the callback’s left-to-right order for every prefix. No fitted cadence or resampled event replaces the authored segment.

The list and the fold go through the same `read`. The list starts from a copy of the prefix and the fold from the value folded over that prefix, and both then add the same intervals in the same order. For a pure accumulator the fold therefore equals a left-to-right fold of the list at that second, bit for bit.

P prepared intervals take P setup additions. A disjoint probe adds at most one. With K later cues already started under a partial cue, the bound is 1 + K. Full reduction repeats every completed addition.

[prepareFormationMotionSegments.test.ts](../../src/internal/population-formation/prepareFormationMotionSegments.test.ts) counts both parts apart. `#folds them in that order with no more than the started cues after the prefix` folds text, which keeps the order that a sum would hide, and compares it with the list written by hand. `#searches the cues by halves and folds a late second with one addition` counts the setup additions and one probe for 16 and 32 cues. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One fold stores P + 1 accumulator values, and each probe reads one of them. No probe folds a completed interval again. Render prepares one fold per distinct cycle and evaluates it once per picture.

Different callbacks and initial values have separate histories. A new cue list needs a new reader and new prefixes, so a changed motion and its undo are fresh folds. No shape is built.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.formationGroundRelief

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[formationGroundRelief](../../src/internal/population-formation/formationGroundRelief.ts) returns how much higher the ground is at a world point than under the anchor of a unit. The inputs are the surfaces, the anchor and the point, with an optional height to look down from. The difference preserves authored clearance above the anchor. Absent ground or either missing hit yields zero.

A difference of two heights needs two height queries. The operation asks for no normal, member or layout, and answers zero without a query where the inputs already decide it.

This is a static query of declared surfaces, which belongs to Geometry. It holds no body and judges no contact or support over time. Constant, sloping and gridded height rules, stacked decks and any footprint go through the same ground reader. The exceptions follow from the height rules and coordinates alone, with no rule for a kind of unit or terrain.

The ground and slot case in [AutoMovieGeometryPopulationPublic.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts) supplies the public control. [formationGroundRelief.test.ts](../../src/internal/population-formation/formationGroundRelief.test.ts) covers stacked surfaces, a height to ask from and changed anchors.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L136) is `src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#formationGroundRelief, slot position/rotation, hero composition, cadence segments, and slot motions hold across unrelated layouts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Skip terrain preparation for no surfaces, any number of surfaces at one constant height as determined by [hasUniformGround](../../src/internal/population-formation/hasUniformGround.ts), or an unrestricted query at the anchor XZ. Neither mass nor shape construction contributes.
- Shape construction: Read existing surface height rules and footprints. No triangulation is requested.
- Spatial queries: `prepareReadGroundHeight` uses `prepareWorldGround`, `preparePlanSearch` and `prepareGroundUnder`. The search compares padded plan bounds and coordinate differences, tests footprint membership and selects the highest eligible hit, breaking height ties by original index.
- Coupling: A query with a below limit can select a different surface at the same XZ. Keep both probes in that case unless all surfaces share a constant value.
- Numerical decisions: No new exact predicate is introduced. Compare the delegated rim, below and equal-height decisions with exhaustive evaluation at both sides of each boundary.
- Approximation: Subtract the two selected heights directly. No height fit or interpolation across surface changes is used.

Each skipped case gives the zero of the full query. Over surfaces of one constant height a hit at both points subtracts equal numbers and a miss at either gives zero, with or without a below limit. An unrestricted query at the anchor XZ asks the same question twice. The other cases round once, in the subtraction.

Each zero case builds no index against one for an unconditional two-point query, because the returns stand before `prepareReadGroundHeight`. Every other query builds once, probes the member and probes the anchor only on a hit.

`src/internal/population-formation/formationGroundRelief.test.ts#builds no index where the answer is zero without one` counts the reads of the surfaces. It finds the same zero from both heights asked apart, which does build the index, and requires one build for a sloping query. The other cases compare a ramp, a deck over a floor and misses with heights known by hand. `src/internal/world-surface-height/prepareWorldGround.test.ts#ground index prunes distant polygons and resolves height ties by original order` checks the search over 26 and 50 surfaces, with a bound on its coordinate reads that one index per surface exceeds. That the anchor is probed only on a hit has no counter and follows from the source. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each direct call reads current inputs, prepares at most one ground reader for its two probes and discards it. Two probes on one request justify one preparation, and the zero cases return before it. A caller with many points uses [prepareGroundedFormationPoint](../../src/internal/population-formation/prepareGroundedFormationPoint.ts), which keeps the reader and the datum of a fixed design.

Nothing is kept between calls, so an edited anchor or terrain and its undo are fresh calculations. No shape is built. [formationGroundRelief.test.ts](../../src/internal/population-formation/formationGroundRelief.test.ts) asks with two anchors and with changed surfaces.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.formationSlotPosition

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[formationSlotPosition](../../src/internal/population-formation/formationSlotPosition.ts) answers where one member of a design stands in the world, at rest or at a given progress between two layouts. It checks the requested index before preparation. `prepareFormationPositions.place` requires a designed place, blends optional local arrangements and converts the result to world coordinates. Missing designed places throw a range error.

One position needs the layout that holds the slot, the frame of the unit and the ground at two points. The operation prepares those alone. It lays out no other block, and it reads no ground for a slot without a place.

Static layouts and spatial assembly belong to Geometry. The progress is an argument, so no clock or cue is read here. Render's slot readers place members by the same [prepareFormationPositions](../../src/internal/population-formation/prepareFormationPositions.ts), so one slot and all slots follow one law. Grids, routes, scatters, explicit lists and blocks differ only in the declared layout, and no rule names a model.

The dressing, yaw and terrain case in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) covers grid and block positions.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L136) is `src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#formationGroundRelief, slot position/rotation, hero composition, cadence segments, and slot motions hold across unrelated layouts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Run the range test once. Defer terrain preparation until the design supplies a point. The heading of the population is prepared before, with the layout tables. No mass or model is requested by a single slot.
- Shape construction: `prepareLayoutPoint` dispatches to grid, path, scatter or explicit coordinates. A clipped grid uses `gridPlaces` on its base layer. No mesh is built for placement.
- Spatial queries: Block selection searches cumulative counts. Ground selection follows `prepareGroundedFormationPoint` and `prepareGroundUnder`. Scatter separation and outline membership need their own comparison with an exhaustive placement.
- Coupling: The design remains a prerequisite even with a previous layout. An unavailable source uses the design and an unavailable destination holds the source. Apply heading and relief after the local blend.
- Numerical decisions: Preserve the layout seed, block-local index and dressing streams. Validate exact decisions on the outline rim and at missing slots independently of spatial tolerances.
- Approximation: Progress zero returns the source without preparing the destination. Progress one uses the target when present. Interior progress uses `blendFormationPoint` before ground evaluation.

Every path of `place` that returns calls the world conversion once, and the terrain is prepared in that call. A query therefore prepares at most one ground reader, and none when it refuses the slot.

One query into B blocks prepares the one that holds the slot instead of B, after at most ceil(log2 B) comparisons of cumulative counts. A missing designed point needs no terrain preparation.

`src/internal/population-formation/formationSlotPosition.test.ts#lays out the block that holds the slot and no other` counts the reads of 4 and 8 blocks and compares a point on a slope with one worked out by hand. `#builds the ground for a place and not for a refusal` covers both range failures and counts the reads of the ground. The search over cumulative counts has no counter and follows from the source. The separation of a scatter has its own exact control in [compareScatterGaps.test.ts](../../src/internal/population-formation/compareScatterGaps.test.ts). These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One query prepares one layout reader per layout that it reads and at most one ground reader, and [createPreparedLayouts](../../src/internal/population-formation/createPreparedLayouts.ts) shares paths, outlines and regions between the design and a reform. The readers go with the result. A caller with many slots uses [prepareFormationSlotPosition](../../src/internal/population-formation/prepareFormationSlotPosition.ts), which keeps the common design and terrain.

Nothing is kept between calls, so a changed layout, seed, yaw or terrain and its undo are fresh calculations. No shape is built.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareFormationSlotPosition

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareFormationSlotPosition](../../src/internal/population-formation/prepareFormationSlotPosition.ts) answers the world positions of any number of members of one design, each at rest or between two layouts. It binds the design to `prepareGroundedFormationPoint` and `prepareFormationPlacement`. The result is positions alone, so it computes no lean, prototype or appearance.

Static layouts and spatial assembly belong to Geometry. The progress of a reform is an argument, so no motion is compiled. [preparePopulationSlot](../../src/internal/population-runtime/preparePopulationSlot.ts), which regenerates whole members, shares the placement operation and combines height and lean in [preparePopulationTerrain](../../src/internal/population-runtime/preparePopulationTerrain.ts).

Every declared layout, block, seed, heading and ground goes through the same reader. Neither the number of members nor what they show changes the law.

The public reform and dressing cases in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) cover changed layouts and sloping terrain.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L369) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#A formation slot applies bounded seeded dressing, yaw and terrain relief`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Share the frame and ground datum across slots. `prepareBlockSlots` prepares a block only on its first use. Appearance and mass do not participate.
- Shape construction: [createPreparedLayouts](../../src/internal/population-formation/createPreparedLayouts.ts) binds the population frame, route courses, grid masks and scatter distributions. [scatterTriangleArea](../../src/internal/population-formation/scatterTriangleArea.ts) uses a common dyadic grid for ambiguous cross products. Explicit placements read translations. No member geometry is requested.
- Spatial queries: Use a single ground search for a fixed terrain. A missing datum bypasses all member probes. With a datum, an anchor-coincident member reuses it. Compare selected heights and plan visits with a full surface scan.
- Coupling: Keep block offsets, block seed and layout dressing local. `prepareFormationPositions` shares the unblocked design reader when a reform names that same layout.
- Numerical decisions: Bounds use cumulative block counts without a signed 32-bit midpoint conversion. The last block handles overflow after the public slot check. No additional sign tests are introduced.
- Approximation: World placement evaluates the original heading and height law after blending. Equal endpoints need no interpolation. Compare final displacement in the design’s frame.

The datum is read once at preparation. Without one the terrain reader is a constant, so no member is searched. A member at the anchor XZ returns before its search, and any other searches once.

For N valid probes touching B distinct blocks expect B block preparations, at most one ground hierarchy and at most N + 1 height probes. Repeated one-shot placement on nonconstant terrain builds N hierarchies.

`src/internal/population-formation/prepareFormationSlotPosition.test.ts#builds the ground and each block that it touches once for all of its slots` counts the ground builds and block layouts of both over 4 and 8 blocks, in two orders of slots. It requires equal points and an unread last block. The other cases there compare a layout, a reform and a slope with points worked out by hand. The number of height probes has no counter and follows from the source. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One preparation builds one ground reader with its datum, and every slot reads it. [prepareBlockSlots](../../src/internal/population-formation/prepareBlockSlots.ts) builds a block on its first slot and leaves the others untouched. [prepareGridMask](../../src/internal/population-formation/prepareGridMask.ts) retains the accepted ordinals of one layer for an outlined lattice with several identical layers. [gridPlaces](../../src/internal/population-formation/gridPlaces.ts) locates the eligible row span with two binary searches and keeps the stated traversal order. A reform layout is prepared on its first use and then shared.

The readers live within this preparation and read neither appearance nor mass, so such an edit rebuilds nothing. Changed placement inputs need a new preparation, and their undo is a fresh calculation. [prepareFormationSlotPosition.test.ts](../../src/internal/population-formation/prepareFormationSlotPosition.test.ts) counts one layout for each touched block and none for an untouched one.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareFormationSlotRotation

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareFormationSlotRotation](../../src/internal/population-formation/prepareFormationSlotRotation.ts) answers how a member stands at a world point. The inputs are the heading, the share of lean, the ground and the point. The result is one unit quaternion. A member with lean uses the selected normal. A missing normal leaves the member upright.

The answer needs one normal and no height, because the point is given. Without lean, or where every surface has a constant height, no surface is queried.

A normal of a declared surface and an orthonormal basis are static queries and binary64 math, which belong to Geometry. No contact force or balance enters. A person at lean zero, a car at lean one and anything between differ only by that number, and any heading and slope take the same path. A reader that already holds the ground hit of a member uses the same [prepareFormationNormalRotation](../../src/internal/population-formation/prepareFormationNormalRotation.ts) without a second query, as [prepareInstanceTransform](../../src/internal/population-runtime/prepareInstanceTransform.ts) and `IFormationMemberReader.stand` do.

The public slope case in [AutoMovieGeometryPopulationPublic.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts) checks quaternion length. [prepareFormationSlotRotation.test.ts](../../src/internal/population-formation/prepareFormationSlotRotation.test.ts) checks the full orientation on slopes along and across the heading.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L136) is `src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#formationGroundRelief, slot position/rotation, hero composition, cadence segments, and slot motions hold across unrelated layouts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: With zero lean skip reading terrain. With absent or entirely constant-height surfaces skip the ground query. No mass or model geometry is used.
- Shape construction: The normal comes from the declared height rule. No supporting mesh or sampled normal grid is generated here.
- Spatial queries: `prepareReadGroundSample` selects the top eligible surface via `prepareWorldGround` and evaluates its sample. Compare ties, misses and missing normals with exhaustive selection, including the plan search’s rim rule.
- Coupling: Normalize the linear blend of vertical and the ground normal. The cross of up and the yawed front gives the right axis. Cross it with up to recover the tangent front. A parallel front keeps the heading’s right axis. No iterative solve enters the operation.
- Numerical decisions: No exact sign predicate is added by orientation assembly. The inherited surface comparisons decide which normal to read. Check basis handedness and the first equal-height winner.
- Approximation: Use the supplied lean and normal directly. Compare shortest quaternion angle including twist, allowing opposite quaternion signs for the same orientation.

The skipped cases give the rotation of the full path. A constant height states the normal (0, 1, 0), and a normal without a horizontal part returns the upright rotation, as a missing normal and a lean of zero do. The right axis is the cross product of up with the front, or the horizontal right of the heading when that product is zero.

Flat constant surfaces and a missing lean need no index and no normal, against one build and N probes for unconditional sampling. On a slope N members share one build against N for one-shot readers.

`src/internal/population-formation/prepareFormationSlotRotation.test.ts#builds the ground once for all members, and not where it can turn none` counts the builds in each case for 8 and 16 members and requires equal rotations. `#rolls by the slope that lies across its heading, and by the share of its lean` compares the whole quaternion with rolls of 45 and 22.5 degrees. `#sets a car square to a slope of 20 degrees and keeps it heading uphill` checks both axes of a turned member. The number of normal probes has no counter and follows from the source. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The upright quaternion belongs to one prepared reader. The front is evaluated when a sloping normal first needs it and is then kept. On varying terrain [prepareReadGroundSample](../../src/internal/world-surface-height/prepareReadGroundSample.ts) binds [prepareWorldGround](../../src/internal/world-surface-height/prepareWorldGround.ts) once, and every point reads that index. Each row receives one [prepareGroundRule](../../src/internal/surface-ground/prepareGroundRule.ts) for height and normal, so the winner’s cell or slope is not evaluated again for the normal.

Upright results are fresh copies, so a caller cannot change a later answer. Nothing outlives the reader. A changed heading, lean or ground needs a new one, and its undo is a fresh calculation. No shape is built. [prepareFormationSlotRotation.test.ts](../../src/internal/population-formation/prepareFormationSlotRotation.test.ts) counts the preparations and changes a returned rotation before it asks again.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.preparePlaceFormationSlot

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[preparePlaceFormationSlot](../../src/internal/population-formation/preparePlaceFormationSlot.ts) answers where one member stands in the world while its unit moves and it moves within the unit. The inputs are the anchor and heading of the unit, its sampled state, the resting place of the member and the sampled state of the member. The result is the presence, position, heading and full rotation, also for an absent member.

All four fields come from one turned frame and the products of the stated rotations. The operation reads no layout, ground or cue.

Composing given rigid states is binary64 math of static records and belongs to Geometry. Both states are already sampled, so no motion is compiled. Clearance and visibility stay outside. The resting place may come from any layout, a member brings its own rotation or takes the heading, and no rule names a unit or a model. Render's scene graph carries the unit instead and turns member offsets with [prepareRotateFormationLocalOffset](../../src/internal/population-formation/prepareRotateFormationLocalOffset.ts).

The quarter-turned marks and transformed-corner cases in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) supply member controls.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L703) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#A quarter-turned ensemble holds the correct individual marks through multiple sets`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Prepare one yaw axis for the unit and member turns. A supplied member rotation bypasses conversion of its base heading. No mesh or mass is needed.
- Shape construction: The operation transforms an existing point and direction. It does not build a shape.
- Spatial queries: The member is identified by the caller. No spatial index, tie or pruning decision enters this composition.
- Coupling: `prepareFormationFrame` spaces and moves the design point. Apply the member offset as a direction, without spacing or translation. Compose unit turn, base rotation, member yaw and optional member tilt in that order.
- Numerical decisions: Keep presence discrete. Add displayed heading in degrees independently of quaternion tilt. No topology predicate decides a placement.
- Approximation: Retain the sampled pose law, including the tilted pivot. Compare the final position in a common frame and the shortest orientation angle including twist.

`frame.offset` applies the turn and the tilt alone, so a member offset takes neither spacing nor translation and an offset of zero leaves the placed point as it is. A member needs two yaw evaluations, or one when it brings its rotation. A present and an absent member follow the same path.

U unit samples and N member placements prepare the Y axis once instead of 1 + U times, and U unit turns instead of N when N exceeds U.

`src/internal/population-formation/preparePlaceFormationSlot.test.ts#turns the unit once for all of its members` counts the angle reductions of both for 8 and 16 members under a level and a tilted unit, with and without a rotation of their own, and requires equal placements. `#carries a member with a rolling deck and lets it fall on its face there` compares place and axes with values worked out by hand, and the quarter-turn case places an absent member. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The outer reader retains the anchor, the base heading and the yaw axis. Each unit call prepares one frame and one turn, and all members of that unit state read them. A new unit state rebuilds neither the anchor frame nor the axis.

The three stages hold only their own inputs. A changed member needs no preparation, a changed unit needs the middle stage and a changed anchor or heading needs the outer one. An undo repeats that stage from equal inputs. No shape is built.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareRotateFormationLocalOffset

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareRotateFormationLocalOffset](../../src/internal/population-formation/prepareRotateFormationLocalOffset.ts) binds one Y-axis turn for displacements. [prepareFormationFrame](../../src/internal/population-formation/prepareFormationFrame.ts) supplies the combined heading and its inverse. Render’s [buildPopulation](../../../render/src/internal/formation-instancing/buildPopulation.ts) supplies the designed heading when its scene graph carries the motion.

Those callers hold different headings and turn points, corners and member offsets with the same operation. It takes a heading in degrees and knows no population.

The [public rotation case](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L102) exercises multiple headings.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L102) is `src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#rotate and transform helpers apply rigid formation motion across axes and boxes`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Read only the heading and offset components. There are zero mass and model requests even for a repeated turn.
- Shape construction: A displacement has no faces or generating surface.
- Spatial queries: The origin is fixed by the caller. No witness or search is needed.
- Coupling: Compute both horizontal components from the original X and Z. Pass Y through without translation or spacing.
- Numerical decisions: Use [writeSineCosine](../../src/internal/binary64/binary64Operations/writeSineCosine.ts) for both coefficients. Reduce a heading modulo 360 if multiplication by π overflows. This does not establish representability of the final displacement.
- Approximation: The closed form has floating-point rounding. Compare the rotated basis and each final offset with independent quarter-turn and arbitrary-heading controls using the offset length as the reference extent.

Each horizontal component is two products and one sum. The two exact products together are at most the horizontal length r of the offset, and so is their sum. To first order the arithmetic therefore adds at most 2^-52 × r per component. The conversion to radians rounds twice from a rounded π, which turns the angle by at most 2.4 × 2^-53 of its own size and moves the point by that angle times r. The two prepared coefficients come from fdlibm, which states an error below one unit in the last place for each, so together they add at most about 2^-52 × 1.5 × r. The modulus of an overflowing heading is exact.

For N offsets at one heading, one shared angle reduction during setup supplies both trigonometric values. Fresh setup per offset needs N reductions. Probes use neither trigonometry nor a new reduction.

`src/internal/population-formation/prepareRotateFormationLocalOffset.test.ts#reduces its angle once for all offsets` counts 1 against N for 8 and 16 offsets and requires equal results. `#turns an offset about +Y within the rounding of its angle and its products` compares eleven headings with sines and cosines known without a function, inside a bound of this form. `#turns by the rest of a heading whose radians have no finite product` covers the overflow. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Only the two coefficients survive in the reader. Every offset reads them without trigonometry, and Render prepares its reader once for all members of a population.

A changed offset needs no new reader. A changed heading does, and the undo of that change is a fresh calculation from the same heading. The reader is stateless otherwise and builds no shape. [prepareRotateFormationLocalOffset.test.ts](../../src/internal/population-formation/prepareRotateFormationLocalOffset.test.ts) counts one reduction for each prepared heading.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareTransformFormationBounds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareTransformFormationBounds](../../src/internal/population-formation/prepareTransformFormationBounds.ts) answers in which axis-aligned box a designed box lies after its unit has moved, turned, spread and tilted. The inputs are that box, the anchor and heading of the unit and a sampled state. The result is the box about the transformed corners. It applies to the supplied state only and does not certify motion between samples.

An affine image of a box has its extremes at the corners, so the corners are all that the result requires. The operation reads no member, layout or model.

Extents of transformed boxes are static measurements and belong to Geometry. A bound of the way between two states is another question, which `IFormationMotionReader.variation` answers from the cues. Flat, thin and single-point boxes follow from equal coordinates and not from a named shape, and any heading, spacing and tilt use the same corners.

The transformed-corner case in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) enumerates eight corners under unequal spacing and tilt.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L840) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#formation controls compare all transformed corners and the low-detail fallback`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Prepare only distinct horizontal corner pairs. Accumulate extrema during transformation without a moved-corner list or six coordinate arrays. No model or mass is requested.
- Shape construction: An axis-aligned box needs only two extrema per coordinate. This operation emits no faces.
- Spatial queries: Extrema come from corner values without a search hierarchy. Check every transformed corner against the returned inclusive bounds, including collapsed dimensions.
- Coupling: Without tilt, yaw and spacing leave height independent of XZ. Evaluate the lower corners and translate the upper height directly. With tilt, evaluate both distinct heights for each horizontal pair.
- Numerical decisions: Use `Object.is` to preserve distinct signed-zero endpoints. Minima and maxima use binary64 component comparisons. No orientation predicate or outward pruning is introduced.
- Approximation: Retain the original corner arithmetic through `prepareFormationFrame`. No fitted radius or interpolated box replaces the extreme coordinates.

The shortcuts keep the bits of an eight-corner evaluation through the same frame. Without tilt the horizontal coordinates do not read the height, and the upper height goes through the same single addition. With tilt every distinct corner is evaluated, and an equal corner repeats a value that is already included. The transform is affine, so the extremes of the whole box lie at its corners. The corner values round to nearest and not outward, so the box can miss an exact extreme by that rounding.

H distinct horizontal pairs, H ≤ 4, need H local conversions and H level transforms, against eight each for a full box. Tilt needs at most 2H transforms.

`src/internal/population-formation/prepareTransformFormationBounds.test.ts#turns no corner that repeats another` counts the tilted transforms of a box, a wall, a pole, a sheet and a point against eight for each. It compares every extreme with eight corners moved apart. `#bounds the corners of both heights` and the level cases compare boxes worked out by hand. A level transform and a local conversion have no counter, and their number follows from the source. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Preparation converts each distinct corner once and copies the two heights. A new state supplies one frame, and all corners read it. No state is kept for the next one, and each result is a fresh pair of points.

Changed bounds, anchor or heading need a new preparation. Their undo is a fresh calculation from equal inputs. No shape is built.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareTransformFormationPoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareTransformFormationPoint](../../src/internal/population-formation/prepareTransformFormationPoint.ts) answers where one fixed designed world point lies in each of many states of its unit. The inputs are the point, the anchor, the heading and one sampled state for each answer. The result is a world point.

The result needs the local coordinates of the point once and one turned frame per state. [prepareTransformFormationPoints](../../src/internal/population-formation/prepareTransformFormationPoints.ts) answers the other order, many points in one state, through the same [prepareFormationFrame](../../src/internal/population-formation/prepareFormationFrame.ts).

The transform is binary64 math on given coordinates and belongs to Geometry. It interpolates no state, so motion compilation stays in Kinematics. The point can be a member, a corner or any other place, and the law knows neither the unit nor what stands there.

The single and grouped corner comparison in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) uses a nonzero base heading.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L102) is `src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#rotate and transform helpers apply rigid formation motion across axes and boxes`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Convert the fixed point once with `prepareFormationFrame.local`. Only the current state and prepared point are needed at a probe. No geometry or mass is assembled.
- Shape construction: The point has no faces, joins or connectivity to construct.
- Spatial queries: Coordinates are supplied directly. No closest-point or containment test is performed.
- Coupling: Undo base yaw around the anchor in XZ. Apply separate lateral and depth scales, total yaw and translation. A supplied tilt rotates about the translated anchor.
- Numerical decisions: Preserve absolute Y during local conversion. [prepareFormationFrame](../../src/internal/population-formation/prepareFormationFrame.ts) subtracts the original anchor height and tilts the local offset before adding the translated pivot. This avoids cancelling a small offset against a distant world origin. No exact sign test controls this direct transform.
- Approximation: Evaluate the state without temporal interpolation. A tilted probe must retain the point’s lever arm about the pivot. Assess error against a local formation extent.

The single and the grouped reader evaluate the same `local` and `point` functions of the frame in the same order, so both give the same bits for one point and state.

For F states one local conversion replaces F conversions under fresh setup. The sines and cosines fall from 2F pairs to F + 1.

`src/internal/population-formation/prepareTransformFormationPoint.test.ts#turns its point back once for all states` counts the angle reductions of both for 8 and 16 states and requires equal points. The other cases there compare a moved, a turned and a spread point with places worked out by hand. [prepareTransformFormationPoints.test.ts](../../src/internal/population-formation/prepareTransformFormationPoints.test.ts) does the same under tilt through the shared frame. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The closure captures the local coordinates and the fixed anchor frame, and every state reads them. No earlier state is kept, so seeks in any order give the same answers.

A changed point, anchor or heading needs a new preparation, and its undo is a fresh calculation. Changed states need none. No shape is built. [prepareTransformFormationPoint.test.ts](../../src/internal/population-formation/prepareTransformFormationPoint.test.ts) compares the kept reader with a fresh one at every state.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareTransformFormationPoints

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareTransformFormationPoints](../../src/internal/population-formation/prepareTransformFormationPoints.ts) binds one frame per unit state to move a group of world points. Render’s [prepareFormationSpacingOffset](../../../render/src/internal/formation-instancing/prepareFormationSpacingOffset.ts) consumes this reader for spacing corrections.

The caller supplies the points, the anchor and the state. Members, corners and any other points of a population use it alike, and it reads no layout or model.

The transformed-corner control in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) exercises eight points with one tilted frame.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L102) is `src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#rotate and transform helpers apply rigid formation motion across axes and boxes`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Read spacing and translation once per frame. Share the yaw reader and translated pivot. No member model, volume or mass is requested.
- Shape construction: A group of point transforms preserves the caller’s topology. There is no face generation.
- Spatial queries: The group is supplied explicitly. No spatial lookup, node visit or primitive rejection is needed.
- Coupling: Each point has its own inverse base rotation and spacing. `prepareFormationFrame.at` shares total heading, scales and optional tilt across the group.
- Numerical decisions: Compute horizontal origin plus translation before adding each rotated coordinate. Keep Y in world coordinates until the optional pivot rotation. No branch needs an exact predicate.
- Approximation: No affine fit replaces the rotation sequence. Check unequal spacing and tilt against independent basis vectors and translated points in the same frame.

The outer reader evaluates one pair of sine and cosine and each state one more, whatever the number of points. A point then needs products and sums alone. F states of N points therefore need F + 1 pairs, against 2NF with a fresh reader for each.

`src/internal/population-formation/prepareTransformFormationPoints.test.ts#turns its frame once for each state, however many points it carries` counts the angle reductions of both for 8 and 16 points and requires equal results. `#spreads, turns, rolls and moves the points of a unit` compares the anchor and two points with places worked out by hand under a base heading, unequal spacing and tilt. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The outer closure binds the anchor and base heading. Each inner closure retains the coefficients of one state, and all points of that state read them. The inner closures share no mutable value, so an intervening state cannot change an earlier result.

A changed anchor or heading needs a new outer reader, and its undo is a fresh calculation. No shape is built.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareSampleFormationMotion

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareSampleFormationMotion](../../src/internal/population-formation/prepareSampleFormationMotion.ts) selects one formation for Render’s [buildPopulation](../../../render/src/internal/formation-instancing/buildPopulation.ts). The returned reader provides pose, arrangement selection and slot preparation. It samples declared cues without solving motion or contact, so motion compilation stays in Kinematics.

A formation ID and its cues are the only selection. Crowds, vehicles and scattered props of any count, layout or model use the same reader.

The public cadence-order case in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) checks that ID order resolves tied pose starts.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L102) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#A crowd can change the arrangement it stands in, not only its spacing`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Filter matching cues once. Prepare vector, heading, spacing and optional tilt readers per match. Record a layout pair only at an authored layout change. Pose sampling alone builds no terrain, mesh or mass.
- Shape construction: Preparing a layout reference does not construct a layout or emit geometry.
- Spatial queries: `prepareHeldFormationSegments` searches monotone prefix completion times. Spatial pruning does not apply to time selection.
- Coupling: Use one eased fraction for translation, facing, spacing, tilt and reform. A cue without a layout retains the prior arrangement. A new layout starts from the preceding completed target.
- Numerical decisions: Order by start then `compareCodeUnits`. Prefix maxima include both start and end, so an earlier active cue keeps priority through nested ends. Identity precedes the first start.
- Approximation: [prepareFormationCueRatio](../../src/internal/population-formation/prepareFormationCueRatio.ts) compares step times directly to the end. Continuous curves use `prepareEase` and halve the endpoints if the represented span overflows. Retain exact authored targets after completion. The supplied tilt follows the shorter quaternion arc. No new time fit is used.

The two ends of a cue are exact for translation, heading and spacing. Every easing gives zero at the start, where the weights 1 and 0 return the authored start. From the end on the reader returns the authored target itself and blends nothing. The completion times are a running maximum of starts and ends, so they never fall, as the search requires.

With C matching cues, a probe uses at most floor(log2 C) + 1 midpoint reads for C ≥ 2 and none for C ≤ 1. A late linear scan visits C entries.

`src/internal/population-formation/prepareSampleFormationMotion.test.ts#answers the motion and the arrangement of a second with one search` counts the midpoints for 16 and 32 cues and compares each sample with its known value. `#holds each cue back until all before it have passed` compares ten seconds with values worked out by hand over tied, overlapping, stepped and eased cues, at and after their ends. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One preparation sorts the matching cues and builds one segment and at most one layout pair for each. `sample` and the callable reader use the same search over them, and no probe reads the cue list again. `prepareSlots` alone binds a design, so sampling a pose prepares no layout.

The reader keeps no last time or traversal state. It is released with its consumer, and an edited cue needs a new one. The undo of an edit is a fresh calculation. No shape is built. A public case compares a second preparation with the first one. The layout cases of [prepareSampleFormationMotion.test.ts](../../src/internal/population-formation/prepareSampleFormationMotion.test.ts) ask one reader for its arrangements in any order of seconds.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.IFormationMotionReader.sample

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The `sample` member created by [prepareSampleFormationMotion](../../src/internal/population-formation/prepareSampleFormationMotion.ts) returns a motion and optional layout-pair index with its progress. Render’s [buildPopulation](../../../render/src/internal/formation-instancing/buildPopulation.ts) reads it once per picture for the root, the heroes, the spacing and the arrangement, without resolving the cue again.

The answer names a layout pair by index and holds no member. It serves a population of any size and layout.

[AutoMovieGeometryPopulationPublic.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts) compares a mid-cue sample with the callable pose reader and checks progress.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L102) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#A crowd can change the arrangement it stands in, not only its spacing`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Return the prepared identity or completed sample directly during holds. Active reads build the motion and arrangement together. They require no slot, model or mass work.
- Shape construction: An arrangement index selects a pair of declarations. No surface construction occurs.
- Spatial queries: One time search replaces separate pose and arrangement searches. It is independent of member count and has no spatial witness.
- Coupling: Use the same fraction for motion and the active reform. Hold an earlier completed arrangement through later cues without layouts. Return null before the first layout.
- Numerical decisions: Indices advance only on a new layout. Inclusive end selection returns a retained target, even at a tied boundary. No geometric predicate is required.
- Approximation: Keep discrete layout identity and interpolate only continuous fields. Sample an authored step on each side of its exact end. No frame-rate approximation enters the selection.

The callable reader returns the `motion` of this same sample, so both agree at every second by construction. A hold returns a prepared record without a ratio, a blend or a new object.

For C ≥ 2, one search of at most floor(log2 C) + 1 midpoints and one active ratio answer both, versus two searches when pose and arrangement are resolved separately.

`src/internal/population-formation/prepareSampleFormationMotion.test.ts#answers the motion and the arrangement of a second with one search` counts both ways for 16 and 32 cues at the first, the middle and the last cue, and requires the combined count above the bound when the two are asked apart. It compares motion, index and progress with known values. The cases beside it check a held arrangement, the start of a later layout and the null before the first one. The single ratio has no counter and follows from the source. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The member closes over the timeline’s initial and retained records. A hold returns them directly and an active read evaluates one prepared segment. There is no cache of the last time, so a seek in any order reads the same records.

Edited cues need a new timeline, and their undo is a fresh calculation. The callable reader takes its motion from the same sample, so the two cannot disagree. No shape is built. [prepareSampleFormationMotion.test.ts](../../src/internal/population-formation/prepareSampleFormationMotion.test.ts) reads two layouts whose cues hold one pose, so that only the index and the progress change.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.IFormationMotionReader.variation

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The `variation` member created by [prepareFormationMotionVariation](../../src/internal/population-formation/prepareFormationMotionVariation.ts) bounds what the cues of a unit change over a span. It reads declared cues alone and compiles no motion. It names no layout, member or model, so any population uses it. Contact and clearance stay with the caller.

The demand is the collision check of a mounted film between two output instants. [inspectFilmProduction](../../../render/src/internal/production-admission/inspectFilmProduction.ts) runs it when a request asks for motion. By default it tests the whole scene, which holds the drawn crowds. [prepareStrayingReader](../../../render/src/internal/inspection-identity/prepareStrayingReader.ts) asks how far each rigid instance leaves its straight way, and [selectFilmSubject](../../../render/src/internal/production-scheduling/selectFilmSubject.ts) passes the question to [prepareFilmPopulations](../../../render/src/internal/production-scheduling/prepareFilmPopulations.ts).

[preparePopulationStraying](../../../render/src/internal/formation-instancing/preparePopulationStraying.ts) reads this member once for a span and combines it with the place and size of each drawn member. A null answer lets a crowd at rest count as still. A set `rearranges` leaves the member unknown.

[prepareFormationMotionVariation.test.ts](../../src/internal/population-formation/prepareFormationMotionVariation.test.ts) calls this member directly. [preparePopulationStraying.test.ts](../../../render/src/internal/formation-instancing/preparePopulationStraying.test.ts) compares the bound that Render makes of it with the drawn corners of a member, and requires one reading of a span for all members.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Add lengths, radians and spacing changes of the cues that act in the span. No pose, member, layout or mesh is built.
- Shape construction: A bound of declared states has no shape.
- Spatial queries: `passes` in [prepareHeldFormationSegments](../../src/internal/population-formation/prepareHeldFormationSegments.ts) searches the first acting cue and stops after the last one. No spatial pruning is done here.
- Coupling: Translation, turn, lateral and depth changes stay separate, because their effect on a member depends on its own place. The jump from a held state to a cue that takes over is added whole. A cue with a layout sets `rearranges`, since no length covers it.
- Numerical decisions: A cue that acts at the start counts from there, and one that takes over up to and at the end counts too. Null is given only when no cue acts, never for a small sum.
- Approximation: Every easing rises, so [boundFormationCueShare](../../src/internal/population-formation/boundFormationCueShare.ts) takes the share of a cue from the ratios at both ends and adds 16 rounding steps. [boundFormationTurn](../../src/internal/population-formation/boundFormationTurn.ts) enlarges a tilt by 1.0001 for the uneven speed of a normalized chord. No sample is taken.

The sum bounds the distance between any two states of the span. Within one cue translation, heading and spacing are the start plus a rising ratio times one fixed change, so the way travelled is the difference of the ratios at both ends times the length of that change. A tilt turns about one axis, and its factor covers the uneven speed. Between cues the state is held or jumps, and each jump is added whole. The added lengths are therefore the length of the whole way. The 16 rounding steps cover the ratios. The rounding of a blended coordinate grows with its size, and Render adds it from the extent of the member.

For C ≥ 2 cues of which K act in the span, a bound takes at most floor(log2 C) + 1 midpoint reads, K + 1 visits and at most two ratios per acting cue. A control that visits all cues reads C.

[prepareFormationMotionVariation.test.ts](../../src/internal/population-formation/prepareFormationMotionVariation.test.ts) holds the control. `#is never less than the way that the sampled states go` adds the steps between 200 sampled states over 112 spans with jumps, an overlap, a tilt, a step and a layout, and requires each length inside the bound. `#is the share of a cue that the span covers, and the whole of a jump into one` compares the bound itself with values worked out by hand. `#visits the cues that act and finds the first by halves` counts the midpoints and the visited cues for 16 and 32 cues, where a span over all of them visits every one. The number of ratios has no counter and follows from the source. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The bound searches the segments and completion times that `sample` prepared, so the cues are filtered and sorted once for both. A span is computed directly from the acting cues. The reader keeps no span, and Render holds the answer of its latest one for all members of a unit.

Edited cues need a new timeline, and their undo is a fresh calculation. No shape is built. `src/internal/population-formation/prepareFormationMotionVariation.test.ts#follows an edited cue and returns with its undo` compares the bounds before an edit, after it and after its undo.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.IFormationMotionReader.prepareSlots

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareReformSlots](../../src/internal/population-formation/prepareReformSlots.ts) binds the motion reader’s layout pairs to a population design. Render’s [buildPopulation](../../../render/src/internal/formation-instancing/buildPopulation.ts) passes `rest` to the slot reader, `room` to its cue check and uses `prepareMember` for members that a cue or a timed hero changes.

Any placement record works, whether designed or compiled. Grids, routes, scatters, explicit lists and blocks take the same path, and no rule names a layout or a model.

The arrangement case in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) covers a turned design on a slope.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L102) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#A crowd can change the arrangement it stands in, not only its spacing`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Bind the common world reader and design once. With no reforms return a constant member reader without allocating a layout-pair index. No member shape or mass is built.
- Shape construction: Layout preparation dispatches through `prepareLocalPopulationPoint`. Grid outlines, authored paths and scatter regions supply points. Explicit layouts need only their translations.
- Spatial queries: One terrain reader supplies the datum and member elevations. Layout search can include block selection, grid outline tests or seeded scatter separation. Count these separately from world height queries.
- Coupling: Index layout objects by identity. Only an unblocked design can share its reader with an identical whole-unit target. A blocked design must preserve each block’s seed and local index.
- Numerical decisions: Keep index zero for the design and pair order for cue indices. Distinguish a missing placement from an index of zero. There is no approximate layout equality.
- Approximation: Keep exact layout declarations and defer continuous interpolation to the member. Confirm that paths, outlines and terrain preserve the final positional tolerance.

The pair table keeps the order of the reforms, so the index of a sample names its own pair. When every layout is the design itself, `places` holds one reader and each member returns its resting point, which is what each of those pairs would give.

R reforms look up at most 2R references plus the unblocked design in one map, and prepare one reader per distinct whole-unit layout and one design, counting a shared design once. A preparation per reference builds up to 2R readers. A search of a list makes up to 2R comparisons per reference.

`src/internal/population-formation/prepareReformSlots.test.ts#is counted from the outline that places the members` names two outlined layouts in 4 and 8 reforms. It counts two outline preparations for all of them, against one per reform for counting and one for placing when each is prepared apart, and requires equal rooms and places. `#moves a member between the two layouts' slots by reform progress` and `#starts a chained reform from its named layout` compare places worked out by hand. The map lookups have no counter and follow from the source. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call builds one terrain reader with its datum and one table of [createPreparedLayouts](../../src/internal/population-formation/createPreparedLayouts.ts). `rest`, `room` and every member read both. [preparePopulationSlot](../../src/internal/population-runtime/preparePopulationSlot.ts) takes them over through `standing`, so the slot reader prepares no second ground, route or outline for the same design.

Layouts are indexed by identity, so a layout that several cues name has one reader. The tables go with the preparation. A changed design, block seed or cue layout needs a new one, and its undo is a fresh calculation. Appearance is not read here. [prepareReformSlots.test.ts](../../src/internal/population-formation/prepareReformSlots.test.ts) counts one outline for each layout that several cues repeat.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.IFormationSlots.rest

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareFormationPositions](../../src/internal/population-formation/prepareFormationPositions.ts) implements `rest` for the design bound by `prepareReformSlots`. It accepts an optional direct reform, including a layout outside the sampled timeline.

Render’s [buildPopulation](../../../render/src/internal/formation-instancing/buildPopulation.ts) hands `rest` to [preparePopulationSlot](../../src/internal/population-runtime/preparePopulationSlot.ts), which reads every member of the record through it. The compiler and that reader place members by the same `prepareFormationPositions`, so a compiled hero and a drawn member share one law.

[AutoMovieGeometryPopulationPublic.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts) compares slot zero with direct and mid-reform placement.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L102) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#A crowd can change the arrangement it stands in, not only its spacing`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Check the slot before reading the design. Reuse the designed coordinate for the same whole-unit layout. At progress zero skip target preparation. At one skip a distinct source when the destination exists. No mass or model build occurs.
- Shape construction: The layout supplies a point using its own dressing and block frame. No face is generated by the rest reader.
- Spatial queries: Apply the shared ground reader only after the local position is known. A missing datum returns the ungrounded transform. Compare stacked surfaces and off-ground points against exhaustive height selection.
- Coupling: Missing design raises a range error. A missing source falls back to the design and a missing destination retains that source. Equal source and target need no blend.
- Numerical decisions: Keep slot indices and seeded draws independent of query order. Progress zero and one are exact endpoint branches. No geometric tolerance decides a layout change.
- Approximation: `blendFormationPoint` computes a convex combination in local coordinates. Evaluating terrain at that point avoids interpolation of terrain heights across a ridge.

Progress zero and one return a layout point without a blend, so both ends keep its bits. The weights of a blend are the progress and its complement, so each coordinate stays between its two ends up to rounding. The point is raised once, after the last branch, which costs at most one ground search per read.

A read evaluates the design once and at most two distinct additional local layouts. The same-layout and zero-progress branches avoid redundant endpoint evaluations, so a read lays out at most three points where an unconditional blend of design, source and target always takes three. The layout readers behind these points are prepared once for all reads, against one preparation per read in a fresh reader.

`src/internal/population-formation/prepareReformSlots.test.ts#holds a member where it is when the next layout has no place for it` compares `rest` with places worked out by hand at both ends and inside of three chained reforms, with a missing target and a missing source. `src/internal/population-formation/prepareFormationSlotPosition.test.ts#builds the ground and each block that it touches once for all of its slots` counts the shared preparations of the same `prepareFormationPositions`. For a path and a scatter, [materializeCompiledPopulation.test.ts](../../src/internal/population-runtime/materializeCompiledPopulation.test.ts) counts one preparation of a region over all slots, and [AutoMovieGeometryPopulationRuntime.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationRuntime.test.ts) places the members of a route by its length. `src/internal/population-formation/prepareReformSlots.test.ts#lays out no end of a reform that a direct read does not stand on` counts the points of design, source and target in six reads, where each skipped end stays at zero and a blend inside takes all three. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The rest reader and member factory share the same layout readers. An extra layout is prepared on first use within this design and then kept by identity. Each read returns a new point, so a caller that changes it cannot change a later read.

An old reader keeps its own design. An edited design needs a new binding, and its undo is a fresh calculation. No shape is built.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.IFormationSlots.room

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The `room` member in [prepareReformSlots](../../src/internal/population-formation/prepareReformSlots.ts) counts the members that have a place of their own in a layout. Render's [tellPopulationCues](../../../render/src/internal/formation-instancing/tellPopulationCues.ts) reads it for each cue with a layout and reports a layout that is too small. A grid without an outline continues past its count, so Render does not report one that has at least one place.

The count follows the declared layout alone. [populationRoom](../../src/internal/population-runtime/populationRoom.ts) also gives admission the number of members that a design can hold, so a design and a cue are measured by one rule.

`src/internal/population-formation/prepareReformSlots.test.ts#is the number of members that find a place in it` calls `room` for an outlined and an open grid, a route with and without a spacing, a missing route, a scatter and an explicit list. It compares each answer with the number of slots that `rest` places.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Return one count. An explicit list and a grid without an outline need no preparation. No member position, ground height, model or mass is computed.
- Shape construction: Read declared layouts. No mesh is built for a count.
- Spatial queries: [prepareGridMask](../../src/internal/population-formation/prepareGridMask.ts) counts the accepted places of an outlined grid. [courseRoom](../../src/internal/population-formation/courseRoom.ts) counts the stations of a route. A scatter region either holds any number or none.
- Coupling: [populationRoom](../../src/internal/population-runtime/populationRoom.ts) measures a route in the population's own frame, as admission and placement do. Render previously measured it in the world frame, where rounding could give another count.
- Numerical decisions: The outline reader that places the members decides each border place. The stations of a route are the whole number of spacings in its length plus the stated deviation. That sum and the division each round once, so the quotient is off by about one epsilon of itself. Within two epsilons of a whole number `courseRoom` divides the three numbers exactly as integers on one grid. Outside that band the rounded quotient has the right floor.
- Approximation: The count is exact for the prepared outline and the measured length of the route. That length is a sum of chords, and the stated deviation allows for it. No area estimate enters.

After the preparation a count multiplies stored counts, or divides once for a route. It visits no member.

For L distinct cue layouts, counting and placement together prepare at most L outlines, routes and regions. A separate count prepares each one a second time.

`src/internal/population-formation/prepareReformSlots.test.ts#is counted from the outline that places the members` counts the reads of two outlines over 4 and 8 reforms, against two preparations per reform when counting and placing go apart, and requires equal answers. `#is the number of members that find a place in it` compares seven layouts with counts known by hand and with the slots that find a place. `src/internal/population-formation/courseRoom.test.ts#counts a station that the length only just reaches as whole numbers do` compares the count with whole-number division for lengths on a station and a rounding step to either side, and requires that the rounded quotient alone misses some of them. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The member shares the tables of [createPreparedLayouts](../../src/internal/population-formation/createPreparedLayouts.ts) with `rest` and `prepareMember`. The outline, route or region that a count prepares is the one that later places the members, whichever asks first. A repeated count of one layout prepares nothing.

The tables belong to one slot preparation and are released with it. A changed layout or route needs a new preparation, and its undo is a fresh count. No shape is built.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.IFormationSlots.prepareMember

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The member factory in [prepareReformSlots](../../src/internal/population-formation/prepareReformSlots.ts) takes a slot and its supplied resting world point. Render’s [buildPopulation](../../../render/src/internal/formation-instancing/buildPopulation.ts) passes the position produced for that slot. A null arrangement returns that point. The height at any other place comes from the `ground` of the design.

A compiled record holds the surfaces under its resting places and under the layouts of the cues it was compiled with. [preparePopulationCompiler](../../src/internal/population-runtime/preparePopulationCompiler.ts) selects them by the box about both, which also holds every blend between them.

The factory depends on the slot and the layout pairs alone. Every member of any population uses it, and no rule names a model or a layout.

The public arrangement and unrelated-layout cases in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) and [AutoMovieGeometryPopulationPublic.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts) compare prepared and direct positions. [populationInventory.test.ts](../../src/internal/population-runtime/populationInventory.test.ts) sends a unit by a cue to a separate surface and requires that the record keeps it.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L102) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#A crowd can change the arrangement it stands in, not only its spacing`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A timeline with no distinct target returns the resting point without drawing dressing or evaluating a layout. Otherwise lay out this member once per indexed layout, when a sample first reaches that layout. A layout that no sample reaches costs no point and no ground search. Use the supplied resting point for index zero. Draw each required whole-unit dressing component once. No model or mass is built.
- Shape construction: Read existing layout positions. A missing target retains the source. A missing previous layout falls back to the design. No geometry is fabricated for a missing place.
- Spatial queries: Compute one grounded endpoint per non-design layout, when a sample first stops there, and keep it. Null samples and later completed samples need no ground query. Interior samples evaluate relief at the blended position and leave both endpoints unread. With lean and no shared slot reader, preparation searches the resting ground once.
- Coupling: Pair indices select local and settled entries directly. Block dressing uses its own seed and local slot. Whole-unit layout dressing shares the member’s deterministic ratios.
- Numerical decisions: Keep held and absent states separate from numeric coordinates. A zero progress value selects the source and one selects the destination. No approximate endpoint comparison is used.
- Approximation: Interpolate X, Y and Z before applying heading and ground. Do not interpolate grounded endpoints on curved terrain. Compare the final point in the formation frame.

`points` keeps a missing place as null and an unread one as undefined, so an absent place is laid out once too. `settled` fills an end on its first stop. Both keep what a pure reader of slot and layout returns, so a kept answer has the bits of a fresh one in any order of samples.

For R pairs and E distinct non-design layouts at which a sample stops, expect E endpoint conversions against 2R per-pair conversions. One still inside a blend uses one conversion, where raising every endpoint first also spends one per layout. An interior probe uses at most one conversion.

[prepareReformSlots.test.ts](../../src/internal/population-formation/prepareReformSlots.test.ts) holds the control. `#lays out each place of a member once, in any order of samples` counts one layout point per layout over 4 and 8 reforms in three orders of samples, against at least two per reform for direct reads, and requires equal places on a slope. `#holds a member where it is when the next layout has no place for it` compares missing ends with places worked out by hand. `#strews a dressed member alike in every layout and through both readers` covers the dressing. The number of ground searches has no counter and follows from `settled`. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each member keeps the local point of every layout that a sample has reached and the grounded end of every layout at which one has stopped. Later samples read them. All members share the pair table, the layout readers and one terrain reader.

The kept points depend on the slot and the layout alone and not on earlier samples, so seeks in any order give equal answers. They go with the member reader. A changed terrain, seed or layout needs a new slot preparation, and its undo is a fresh calculation. No shape is built. [prepareReformSlots.test.ts](../../src/internal/population-formation/prepareReformSlots.test.ts) reads the samples of one member forwards, backwards and in strides, and requires the direct place at each.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.IFormationMemberReader.stand

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The `stand` member that [prepareReformSlots](../../src/internal/population-formation/prepareReformSlots.ts) gives each member returns its position under an arrangement and the change of its lean from rest. Render's [writePopulationArrangement](../../../render/src/internal/formation-instancing/writePopulationArrangement.ts) reads it once per member and rewrite. [placeSlotExceptions](../../../render/src/internal/formation-instancing/placeSlotExceptions.ts) reuses that answer for the members with cues of their own.

[holdFormationMember](../../src/internal/population-formation/holdFormationMember.ts) answers for a unit that no cue rearranges. The turn follows from the stated `lean` and the ground normal, so any figure or prop that leans uses it. A lean of zero or a level ground needs no special caller.

The cases under "the stand of a leaning member" in [prepareReformSlots.test.ts](../../src/internal/population-formation/prepareReformSlots.test.ts) call `stand` at rest, at both ends of a reform and between them.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Return a position and a turn. The turn is null at rest, without lean and where every surface is level, and no normal is read there. The plain reader returns the position without a normal between layouts.
- Shape construction: Read the declared height rules. No supporting mesh is built.
- Spatial queries: [preparePopulationTerrain](../../src/internal/population-runtime/preparePopulationTerrain.ts) takes the height and the normal from one ground hit. The highest surface and its ties are therefore the same for both.
- Coupling: Blend the local point, raise it and then compute the lean. The turn undoes the resting lean and applies the lean of the current normal. The caller applies it after the resting rotation.
- Numerical decisions: No comparison is added. Exact progress values of zero and one select the ends.
- Approximation: The lean follows the ground at the blended point. No rotation between the two ends is interpolated.

At rest the position is the supplied point and the turn is null, so rest adds no rounding. The plain reader asks for the same position without the normal, and the height does not depend on that request. Both forms therefore give one position.

N leaning members over F rewrites strictly between two layouts need at most N × F ground searches, because a member that passes the anchor XZ needs none. Separate reads of the height and the normal need 2N × F. A member with its own cue adds no search to a rewrite.

[prepareReformSlots.test.ts](../../src/internal/population-formation/prepareReformSlots.test.ts) holds the control for the result. `#rises with the slope and rolls onto it` compares place and turn with values worked out by hand on a slope of 45 degrees. `#agrees with a height and a normal that are asked apart` compares four samples with separate readers of the height and the rotation, which make the two searches. `#is the same whether the reader of the slots has met its ground or not` covers the shared resting normal. A ground search has no counter that a test can reach, so the two bounds follow from the single call of `terrain` in `settle`. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each member keeps its undone resting lean and each end once a sample has stopped there. [preparePopulationSlot](../../src/internal/population-runtime/preparePopulationSlot.ts) hands its resting normal to the member reader when both share one preparation, so the resting ground is searched once for both. A reader prepared without it searches that ground once itself. Render keeps the answer of a rewrite for members with their own cues.

The normals are released with the slot preparation. A changed lean, ground or layout needs a new preparation, and its undo is a fresh calculation. No shape is built. [prepareReformSlots.test.ts](../../src/internal/population-formation/prepareReformSlots.test.ts) requires equal answers with and without the handed normal. The saved search follows from the source, since no counter reaches it.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareSampleFormationSlotMotion

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareSampleFormationSlotMotion](../../src/internal/population-formation/prepareSampleFormationSlotMotion.ts) answers the state of one member at any second. The inputs are the declared cues, the ID of the unit and the slot. The result is the presence, offset, heading and tilt that its own cues give it. `prepareFormationSlotSegment` keeps the starting presence during a cue and the authored target from its end.

Only the cues that name the slot can change that state, so the operation filters them first and prepares no other track. It reads no layout, place or model.

The cues state both ends and the easing. Reading them is a blend of given values, as in `prepareSampleFormationMotion`. No pose is solved and nothing is fitted or scheduled, so motion compilation stays in Kinematics. A unit is an ID and a member an index, so cues of any unit, count and overlap use the same reader. [prepareSampleFormationSlotMotions](../../src/internal/population-formation/prepareSampleFormationSlotMotions.ts) answers the same for several members through the same segments.

The tied-slot case in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) checks presence and identity against the batched reader.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L881) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#formation controls share slot selection and retain tied cues by id`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Filter before constructing interpolators. Empty tracks return identity and a single cue is sampled by direct comparisons without a search. Neither geometry nor mass contributes.
- Shape construction: The track describes displacement and rotation. No shape or topology is prepared.
- Spatial queries: Membership and ordered time selection operate on IDs, indices and seconds. Spatial pruning does not apply.
- Coupling: Blend offset, heading and optional tilt from the same eased ratio. Capture starting presence once. Preserve the exact target through the following gap.
- Numerical decisions: `compareFormationSlotCues` resolves equal starts by code-unit ID. `prepareHeldFormationSegments` preserves earlier active cues even when later cues end first. No sign predicate is introduced.
- Approximation: No interpolation is applied to membership or presence. Check offset, shortest rotation and presence at the start, just before the end and at the end.

The offset and heading at the start of a cue are the authored ones, because the weights are then 1 and 0. The end returns the authored state itself, its presence included.

A preparation over M source cues inspects each once plus relevant slot membership. With C matches, repeated probes inspect no source arrays and at most floor(log2 C) + 1 midpoints for C ≥ 2. A fresh scan repeats M visits.

[prepareSampleFormationSlotMotions.test.ts](../../src/internal/population-formation/prepareSampleFormationSlotMotions.test.ts) holds the control. `#blends one slot through its own cues and holds what each of them leaves` compares offset and presence with values worked out by hand at the start, inside and from the end of two cues. `#visits each cue once for all slots, and none to read a second` counts M visits for each single-slot reader. Its midpoint count belongs to the grouped reader, which sorts and searches through the same `prepareHeldFormationSegments`. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One preparation scans the cues, sorts the matches and builds one segment for each. Every probe searches those segments without reading the source list again. A caller with several slots uses the grouped form, which scans the cues once for all of them.

The timeline and the borrowed end states belong to one reader. Changed membership, timing, presence or endpoints need a new one, and their undo is a fresh calculation. No shape is built.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareSampleFormationSlotMotions

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareSampleFormationSlotMotions](../../src/internal/population-formation/prepareSampleFormationSlotMotions.ts) prepares readers for Render’s [findSlotExceptions](../../../render/src/internal/formation-instancing/findSlotExceptions.ts). Selected members sharing a cue use one prepared interpolator. Unselected or untouched indices return identity.

Slots are indices and cues are identities, so the reader serves any population without knowing its members. It samples declared states and compiles no motion.

The public slot-selection case in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) includes repeated slot IDs, two selected members and an omitted member.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L881) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#formation controls share slot selection and retain tied cues by id`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: An empty selection or cue list exits before indexing. Walk matching slot lists directly and suppress repeated membership at the current list tail. Prepare only touched tracks, without meshes or mass.
- Shape construction: Only cue references and interpolation state are shared. No model or shape is generated.
- Spatial queries: Index by requested slot number and cue identity. No spatial proximity, pruning or surface decision is involved.
- Coupling: Compare complete cue sequences by identity before sharing an ordered reader. Distinct sequences retain their own holds. `segmentOf` shares individual segments even when the surrounding tracks differ.
- Numerical decisions: Sort matching tracks by start then code-unit ID. Keep presence discrete and preserve target identity on completion. No exact geometric predicates are required.
- Approximation: Use the single-slot segment law. No interpolation between different members or time quantization is introduced.

A shared reader has the same cue objects in the same source order, so it sorts to the same track and answers alike. Each slot is compared with at most one earlier track, the latest one with its first cue. The identity comparisons are therefore at most the sum of the track lengths, and not one per pair of slots.

S selected slots and M input cues need M source visits instead of S × M for separate readers, and one segment per distinct selected cue. S identical multi-cue tracks need one sort and one completion table instead of S.

`src/internal/population-formation/prepareSampleFormationSlotMotions.test.ts#visits each cue once for all slots, and none to read a second` counts the visits of both for 8 and 16 slots, where every cue moves all slots and where each moves one. It bounds the midpoints of every probe, requires no visit while seconds are read, compares each state with a single-slot reader and requires one shared track in the dense plan alone. The comparisons of membership and the retained references have no counter and follow from the source. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One scan of the cues fills one track per selected slot. A cue that several slots name has one segment, and slots with the same sequence of cues share one reader with its sort and completion table. Slots that no cue names prepare nothing. The returned lookup reads prepared readers and falls back to identity.

The maps are local to the preparation. Changed cues or membership need a new one, and their undo is a fresh calculation. No shape is built. [prepareSampleFormationSlotMotions.test.ts](../../src/internal/population-formation/prepareSampleFormationSlotMotions.test.ts) checks which slots share a reader and that an unselected slot answers identity.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.IFormationSlotReader.variation

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The `variation` member created by [prepareFormationSlotVariation](../../src/internal/population-formation/prepareFormationSlotVariation.ts) bounds what its own cues change on one member over a span, and tells whether it leaves or enters the picture. Slots are indices, so any population uses it. It compiles no motion and judges no clearance.

Render's [findSlotExceptions](../../../render/src/internal/formation-instancing/findSlotExceptions.ts) keeps it for each named member and adds the exchange with a timed hero. [preparePopulationStraying](../../../render/src/internal/formation-instancing/preparePopulationStraying.ts) reads it for the member that a check asks about.

The demand is the collision check between two output instants in [inspectFilmProduction](../../../render/src/internal/production-admission/inspectFilmProduction.ts). [prepareStrayingReader](../../../render/src/internal/inspection-identity/prepareStrayingReader.ts) names the instance by its slot, and [selectFilmSubject](../../../render/src/internal/production-scheduling/selectFilmSubject.ts) passes the question to [prepareFilmPopulations](../../../render/src/internal/production-scheduling/prepareFilmPopulations.ts). The offset and the turn enlarge the bound of that member alone. A set `switches` leaves it unknown.

[prepareFormationSlotVariation.test.ts](../../src/internal/population-formation/prepareFormationSlotVariation.test.ts) calls this member directly. [preparePopulationStraying.test.ts](../../../render/src/internal/formation-instancing/preparePopulationStraying.test.ts) moves a member by its own cue inside a moving unit and requires that a switch leaves it unknown.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Add the offset and the turn of the acting cues and compare their presence. A member without cues answers null at once. No pose or mesh is built.
- Shape construction: A bound of declared states has no shape.
- Spatial queries: The search is on completion times. No spatial pruning is done here.
- Coupling: The offset stays apart from the turn, because the turn moves the drawn points by the size of the member. The caller joins both with the motion of the unit.
- Numerical decisions: Presence is compared at each jump and at each end that lies in the span. Null is given only when no cue acts.
- Approximation: The share of a cue and its turn have the bounds of the unit reader. No sample is taken.

During a cue the presence is that of its start, so it can change only when a cue takes over or ends. Both places are compared, and a clear `switches` therefore means one presence over the whole span. The offset and the turn add up as in the unit reader, by the same rising ratio.

For a track of C ≥ 2 cues of which K act, a bound takes at most floor(log2 C) + 1 midpoint reads and K + 1 visits, against C for a full walk.

[prepareFormationSlotVariation.test.ts](../../src/internal/population-formation/prepareFormationSlotVariation.test.ts) holds the control. `#is never less than the way that the sampled states go, and tells each switch` adds the steps between 200 sampled states over 88 spans whose cues touch, overlap, fall and end at the end of a span. It requires both lengths inside the bound and `switches` exactly where a change of presence is known. `#is the share of a cue that the span covers, and nothing where one state holds` compares the bound with values worked out by hand. `#visits the cues that act and finds the first by halves` counts the midpoints and the visited cues for 16 and 32 cues against a span over all of them. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The bound reads the ordered cues and completion times of the track that samples the member. Members with the same sequence share one reader, so its sort and table serve all of them. A span is computed directly and nothing of it is kept.

Changed cues or membership need a new preparation, and their undo is a fresh calculation. No shape is built. `src/internal/population-formation/prepareFormationSlotVariation.test.ts#follows an edited cue and returns with its undo` compares the bounds after an edit and after its undo.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.selectFormationLod

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[selectFormationLod](../../src/internal/population-formation/selectFormationLod.ts) selects the tier used by Render’s [showPopulationChunks](../../../render/src/internal/formation-instancing/showPopulationChunks.ts) from the projected diameter of a batch. Render passes no previous tier, so its choice depends on the picture alone. A caller that plays pictures in order can pass one to hold a tier inside the deadband. The input contract supplies strictly descending pixel thresholds. An empty list throws.

The thresholds and deadbands come from the caller’s levels. The selection adds none of its own and names no model or tier. It returns the caller’s own record, so a level can carry any further data.

The public hysteresis case in [AutoMovieGeometryPopulationPublic.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts) and the low-detail fallback in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) cover tier changes and list identity.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L62) is `src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#selectFormationLod applies deadband hysteresis across unrelated LOD lists and rejects empty lists`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One level needs no comparison. For larger lists search the thresholds and skip all tier-name reads when the previous tier is absent. No model build or mass work is requested.
- Shape construction: Return the selected record by identity. Building or simplifying its mesh belongs to a different operation.
- Spatial queries: The search is on ordered pixel thresholds. No geometric visibility estimate or spatial index enters selection.
- Coupling: Find the first reached level with the final level as fallback. If the previous name resolves, the finer of the two levels supplies the deadband. Unknown names leave the selection unchanged.
- Numerical decisions: An exact threshold is reached. Retain the previous finer level at the lower edge and switch to finer at the upper edge. These binary64 comparisons use no geometric sign predicate.
- Approximation: Use declared pixel thresholds and deadbands directly. Do not interpolate a tier or introduce a tolerance at a switch.

With descending thresholds a reached level is followed only by reached levels, so the midpoint search returns the first reached one. The last level is never probed and remains when no other is reached. A linear first-match selection therefore gives the same level.

L levels need at most ceil(log2 L) threshold probes before hysteresis, against L for a linear miss. A previous tier may need L name comparisons and one boundary read.

[selectFormationLod.test.ts](../../src/internal/population-formation/selectFormationLod.test.ts) holds the control. `#halves a long list and finds the level that a walk from its front finds` counts the thresholds of both for 8, 16 and 32 levels and requires the same record at, between and beyond the thresholds. `#Skip impossible population tier lookups on a missing first result` counts no name without a previous tier and L names for an unknown one. `#keeps the previous level inside the deadband of the boundary between the two` checks both edges. These cases are written and have no recorded run. The verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A selection is a direct search of a short list that the caller already holds, so there is nothing to prepare or keep. The previous tier is an argument, so the selector itself retains no state.

Each call reads the current thresholds, so a changed list and its undo are fresh selections. It builds no shape and returns an existing record. [selectFormationLod.test.ts](../../src/internal/population-formation/selectFormationLod.test.ts) asks over lists of different length and with a previous name that a list does not hold.

- satisfied: true
