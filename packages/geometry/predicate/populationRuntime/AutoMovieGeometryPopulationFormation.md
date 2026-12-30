# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.compileFormationStageMarks

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[compileFormationStageMarks](../../src/internal/population-formation/compileFormationStageMarks.ts) converts absolute lateral and depth marks to member offsets in the designed frame. `gatherPopulations` collects distinct path and message pairs in encounter order alongside playable cues. Shot admission owns duration and clearance.

The quarter-turned ensemble case in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) covers successive destinations and invalid sets. No current run establishes the cue or finding order.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L703) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#A quarter-turned ensemble holds the correct individual marks through multiple sets`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Defer placement until a mark survives range, duplicate and hero checks. An empty sheet skips the hero table. No meshes or mass totals enter a cue.
- Shape construction: Block transforms and layout samples supply coordinates. [gridPlaces](../../src/internal/population-formation/gridPlaces.ts) bounds the candidate rows using [beyondPlanarPad](../../src/internal/planar-outline/beyondPlanarPad.ts) before checking outline membership. No surface is constructed for a mark.
- Spatial queries: [prepareDesignedPoint](../../src/internal/population-formation/prepareDesignedPoint.ts) requests local XZ only. [prepareLocalPopulationPoint](../../src/internal/population-formation/prepareLocalPopulationPoint.ts) skips both world relief and the scatter height rule. Spacing still uses each generated three-dimensional point.
- Coupling: Carry each slot’s preceding target and fixed origin across sets. Clamp an overlapping start to the previous end, rename repeated IDs and omit intervals with no positive remainder. Continue reporting independent interval and mark findings, including missing local positions. Invalid sets never update member targets.
- Numerical decisions: Slot membership and chronological comparisons use the supplied numbers. There is no new geometric sign decision in the mark compiler.
- Approximation: Subtract the designed XZ position once per destination. No interpolation of marks or inferred foot trajectory enters compilation.

For M accepted marks on D distinct slots, expect D origin reads against M for independent placement per mark. Compare full cue records, generated IDs and ordered errors on the same sheet. Geometry lacks a current count and independent result.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The request holds one origin and last target per accepted slot. `prepareBlockSlots` builds only accessed block readers. A new sheet starts with empty history. The public edit and undo case changes a lateral mark. Distinct-slot counts and unchanged-block reuse remain unverified.

- satisfied: false

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareComposeFormationHeroTransform

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareComposeFormationHeroTransform](../../src/internal/population-formation/prepareComposeFormationHeroTransform.ts) places a promoted hero for Render’s `preparePopulationHeroes`. The sampled formation moves the base slot. The node contributes its world displacement, rotation and scale.

The unrelated-layout composition case in [AutoMovieGeometryPopulationPublic.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts) exercises the displaced hero. There is no same-revision consumer result.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L136) is `src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#formationGroundRelief, slot position/rotation, hero composition, cadence segments, and slot motions hold across unrelated layouts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Prepare the base point and yaw axis once. The sampled transform needs neither model construction nor mass.
- Shape construction: Only translation, quaternion and scale fields are emitted. No face or join is generated.
- Spatial queries: `prepareTransformFormationPoint` maps a known slot directly. No spatial search selects a hero.
- Coupling: Add each source-minus-base coordinate after moving the slot. Multiply tilt after unit yaw and then apply that combined turn to the source rotation. Copy the scale for the output owner.
- Numerical decisions: Keep subtraction before addition to preserve world-axis displacement. `prepareFormationTurn` uses the shared Y axis. No sign predicates are required.
- Approximation: Use the supplied transform at the sample time. Check translation against the base extent and full orientation including twist. No time fit is introduced.

Across F frames the prepared hero needs one axis normalization and one base conversion instead of F of each in a fresh composition. The former per-frame displacement vector is absent. Independent rotated, tilted and scaled controls and allocation counts are pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The closure owns the prepared base, anchor frame and yaw reader. Source changes require only a sample. A changed base or heading needs a new reader. Geometry still needs parity after edits and undo with the Render consumer.

- satisfied: false

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareFormationMotionSegments

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareFormationMotionSegments](../../src/internal/population-formation/prepareFormationMotionSegments.ts) converts matching cues to horizontal distance, unsigned turn and elapsed seconds. Render’s cadence reader can apply its stride and radius separately. Stable start order preserves the input order of ties.

The cadence-order case in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) contrasts tied starts with pose order and covers gaps and the five easing laws. Current results are unavailable.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L915) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#formation controls distinguish cadence order from pose order, gaps and overlaps`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Prepare only matching cues. A fully covered cue retains its motion with zero elapsed time and skips distance, turn and easing preparation. No shapes or mass enter the prefix.
- Shape construction: Intervals carry scalar measures. No curve tessellation or face generation is requested.
- Spatial queries: Lookup uses ordered times. No geometric pruning or witness is involved.
- Coupling: Each cue begins contributing at the greater of its start and previous coverage. Complete the previous motion through gaps. Later cues already started during a partial interval still emit zero-duration entries in order.
- Numerical decisions: Search the monotone pair of conditions start strictly before t and coverage through t. This distinguishes a zero-duration cue at its start from a completed positive interval. There is no geometric predicate.
- Approximation: Use the same `prepareFormationCueRatio` as the pose sampler. Subtract eased progress at the effective start and force completion to one. Jumps between cues add no travel.

For C matches store at most 2C intervals. A read copies the requested prefix and evaluates at most one partial easing, even when intervals overlap. A traversal reevaluates earlier intervals. Compare every segment with a stable chronological walk, including nested and coincident ends. Counts and equality remain unproved.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared prefix and effective ends belong to one reader. A list probe copies each completed record so an edited result cannot change later seeks or folds. `IFormationCadenceReader.prepareFold` consumes the same sequence. Rebuild after changing cue timing, motion, endpoints or easing. No current edit and undo comparison establishes overlap behavior or ordered output.

- satisfied: false

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.IFormationCadenceReader.prepareFold

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The nested `prepareFold` in [prepareFormationMotionSegments](../../src/internal/population-formation/prepareFormationMotionSegments.ts) accepts an initial value and a pure accumulator. Render’s `prepareApplyFormationClipCadence` supplies `prepareFormationMotionSegment`, which also observes motion changes on zero-distance entries.

[AutoMovieGeometryPopulationPublic.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts) counts additions for 16 and 32 cues. The cadence-order case in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) includes a nested cue. Neither was run on this implementation.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L915) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#formation controls distinguish cadence order from pose order, gaps and overlaps`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Fold each stored interval once and query a prefix value directly. No cadence list, mesh or mass aggregation is needed per folded read.
- Shape construction: The callback receives interval records. Geometry introduces no surface or topology.
- Spatial queries: The binary search indexes completed times, so bounds on spatial node visits do not apply.
- Coupling: An arbitrary accumulator can depend on every ordered motion transition. Apply the incomplete cue first, then each later started cue covered by it. A partial gap needs just the held motion.
- Numerical decisions: Strict starts and inclusive ends preserve order at shared boundaries. No associativity, subtraction of accumulated totals or geometric predicate is assumed.
- Approximation: Keep the callback’s left-to-right order for every prefix. No fitted cadence or resampled event replaces the authored segment.

For P prepared intervals, expect P setup additions. A disjoint probe adds at most one. With K later cues already started under a partial cue, the bound is 1 + K. Full reduction repeats every completed addition. Compare against an ordered noncommutative fold and count setup and queries separately. This proof is pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Store P + 1 accumulator values per fold. Different callbacks and initial values have separate histories. A new cue list needs new prefixes. Confirm that a changed motion alone alters the callback result and undo restores it without replay of complete segments.

- satisfied: false

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.formationGroundRelief

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[formationGroundRelief](../../src/internal/population-formation/formationGroundRelief.ts) returns the world height difference at the requested point and the formation anchor. This preserves authored clearance above the anchor. Absent ground or either missing hit yields zero.

The ground and slot case in [AutoMovieGeometryPopulationPublic.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts) supplies the public control. Current evidence does not establish stacked surfaces or mutable anchors.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L136) is `src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#formationGroundRelief, slot position/rotation, hero composition, cadence segments, and slot motions hold across unrelated layouts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Skip terrain preparation for no surfaces, any number of surfaces at one constant height as determined by [hasUniformGround](../../src/internal/population-formation/hasUniformGround.ts), or an unrestricted query at the anchor XZ. Neither mass nor shape construction contributes.
- Shape construction: Read existing surface height rules and footprints. No triangulation is requested.
- Spatial queries: `prepareReadGroundHeight` uses `prepareWorldGround`, `preparePlanSearch` and `prepareGroundUnder`. The search compares padded plan bounds and coordinate differences, tests footprint membership and selects the highest eligible hit, breaking height ties by original index.
- Coupling: A query with a below limit can select a different surface at the same XZ. Keep both probes in that case unless all surfaces share a constant value.
- Numerical decisions: No new exact predicate is introduced. Compare the delegated rim, below and equal-height decisions with exhaustive evaluation at both sides of each boundary.
- Approximation: Subtract the two selected heights directly. No height fit or interpolation across surface changes is used.

Expect zero index builds in each proven zero case against one for an unconditional two-point query. Otherwise build once, probe the member and probe the anchor only on a hit. Exhaustive witness, visit and primitive counts remain outstanding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each direct call reads current inputs and discards the ground reader. `prepareGroundedFormationPoint` instead retains a datum for a fixed design. Geometry needs an anchor and terrain edit and undo comparison with a fresh query and a positive preparation control.

- satisfied: false

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.formationSlotPosition

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[formationSlotPosition](../../src/internal/population-formation/formationSlotPosition.ts) checks one requested index before preparation. `prepareFormationPositions.place` requires a designed place, blends optional local arrangements and converts the result to world coordinates. Missing designed places throw a range error.

The dressing, yaw and terrain case in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) covers grid and block positions. The public suite has no observed result for this revision.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L136) is `src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#formationGroundRelief, slot position/rotation, hero composition, cadence segments, and slot motions hold across unrelated layouts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Run the range test once. Defer world and terrain preparation until the design supplies a point. No mass or model is requested by a single slot.
- Shape construction: `prepareLayoutPoint` dispatches to grid, path, scatter or explicit coordinates. A clipped grid uses `gridPlaces` on its base layer. No mesh is built for placement.
- Spatial queries: Block selection searches cumulative counts. Ground selection follows `prepareGroundedFormationPoint` and `prepareGroundUnder`. Scatter separation and outline membership need their own comparison with an exhaustive placement.
- Coupling: The design remains a prerequisite even with a previous layout. An unavailable source uses the design and an unavailable destination holds the source. Apply heading and relief after the local blend.
- Numerical decisions: Preserve the layout seed, block-local index and dressing streams. Validate exact decisions on the outline rim and at missing slots independently of spatial tolerances.
- Approximation: Progress zero returns the source without preparing the destination. Progress one uses the target when present. Interior progress uses `blendFormationPoint` before ground evaluation.

For one query into B blocks, prepare one selected block instead of B. A missing designed point needs zero world preparations. Compare independently placed world points and both range failures. The new work limits and downstream error bounds are unverified.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Discard the one-shot readers with the result. For multiple probes `prepareFormationSlotPosition` keeps the common design and terrain. Fresh comparisons after changes to layout, seed, yaw and terrain are pending.

- satisfied: false

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareFormationSlotPosition

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareFormationSlotPosition](../../src/internal/population-formation/prepareFormationSlotPosition.ts) binds a fixed design to `prepareGroundedFormationPoint` and `prepareFormationPlacement`. [preparePopulationSlot](../../src/internal/population-runtime/preparePopulationSlot.ts) shares the placement operation and combines height and lean in [preparePopulationTerrain](../../src/internal/population-runtime/preparePopulationTerrain.ts).

The public reform and dressing cases in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) cover changed layouts and sloping terrain. No result on the changed revision is available.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L369) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#A formation slot applies bounded seeded dressing, yaw and terrain relief`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Share the frame and ground datum across slots. `prepareBlockSlots` prepares a block only on its first use. Appearance and mass do not participate.
- Shape construction: [createPreparedLayouts](../../src/internal/population-formation/createPreparedLayouts.ts) binds the population frame, route courses, grid masks and scatter distributions. [scatterTriangleArea](../../src/internal/population-formation/scatterTriangleArea.ts) uses a common dyadic grid for ambiguous cross products. Explicit placements read translations. No member geometry is requested.
- Spatial queries: Use a single ground search for a fixed terrain. A missing datum bypasses all member probes. With a datum, an anchor-coincident member reuses it. Compare selected heights and plan visits with a full surface scan.
- Coupling: Keep block offsets, block seed and layout dressing local. `prepareFormationPositions` shares the unblocked design reader when a reform names that same layout.
- Numerical decisions: Bounds use cumulative block counts without a signed 32-bit midpoint conversion. The last block handles overflow after the public slot check. No additional sign tests are introduced.
- Approximation: World placement evaluates the original heading and height law after blending. Equal endpoints need no interpolation. Compare final displacement in the design’s frame.

For N valid probes touching B distinct blocks expect B block preparations, at most one ground hierarchy and at most N + 1 height probes. Repeated one-shot placement on nonconstant terrain can build N hierarchies. Independent count and error comparisons are pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[prepareGridMask](../../src/internal/population-formation/prepareGridMask.ts) retains B accepted ordinals for an outlined lattice with L identical horizontal layers, instead of B × L ordinals. [gridPlaces](../../src/internal/population-formation/gridPlaces.ts) locates the eligible row span with two binary searches and keeps the stated traversal order. Layout readers live within this preparation. A fixed caller can reuse them for rest and reform. Recreate on changed placement inputs. Verify no unrelated block preparation, no geometry work on appearance or mass edits and fresh parity on undo.

- satisfied: false

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareFormationSlotRotation

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareFormationSlotRotation](../../src/internal/population-formation/prepareFormationSlotRotation.ts) supplies Render’s `preparePopulationMatrix`. [prepareInstanceTransform](../../src/internal/population-runtime/prepareInstanceTransform.ts) uses the same [prepareFormationNormalRotation](../../src/internal/population-formation/prepareFormationNormalRotation.ts) with the member’s existing ground hit. A member with lean uses the selected normal. A missing normal leaves the member upright.

The public slope case in [AutoMovieGeometryPopulationPublic.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts) checks quaternion length. It does not establish full orientation on the current revision.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L136) is `src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#formationGroundRelief, slot position/rotation, hero composition, cadence segments, and slot motions hold across unrelated layouts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: With zero lean skip reading terrain. With absent or entirely constant-height surfaces skip the ground query. No mass or model geometry is used.
- Shape construction: The normal comes from the declared height rule. No supporting mesh or sampled normal grid is generated here.
- Spatial queries: `prepareReadGroundSample` selects the top eligible surface via `prepareWorldGround` and evaluates its sample. Compare ties, misses and missing normals with exhaustive selection, including the plan search’s rim rule.
- Coupling: Normalize the linear blend of vertical and the ground normal. The cross of up and the yawed front gives the right axis. Cross it with up to recover the tangent front. A parallel front keeps the heading’s right axis. No iterative solve enters the operation.
- Numerical decisions: No exact sign predicate is added by orientation assembly. The inherited surface comparisons decide which normal to read. Check basis handedness and the first equal-height winner.
- Approximation: Use the supplied lean and normal directly. Compare shortest quaternion angle including twist, allowing opposite quaternion signs for the same orientation.

On flat constant surfaces expect zero index builds and zero normal probes against one build and N probes for unconditional sampling. A slope is the positive control. Geometry still needs measured counts and independent angular checks.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The upright quaternion belongs to one prepared reader. The front is first evaluated when a sloping normal needs it. Upright results are fresh copies. On varying terrain [prepareReadGroundSample](../../src/internal/world-surface-height/prepareReadGroundSample.ts) binds [prepareWorldGround](../../src/internal/world-surface-height/prepareWorldGround.ts) once. Each row receives one [prepareGroundRule](../../src/internal/surface-ground/prepareGroundRule.ts) for height and normal. A lattice cell or graded slope survives selection until the winner’s normal is requested. Independent counts for preparation and edits are pending.

- satisfied: false

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.preparePlaceFormationSlot

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[preparePlaceFormationSlot](../../src/internal/population-formation/preparePlaceFormationSlot.ts) composes the unit frame and a member state. It returns presence, position, heading and full rotation even when the member is absent. Clearance and visibility remain consumer decisions.

The quarter-turned marks and transformed-corner cases in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) supply member controls. No current run establishes placement and orientation together.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L703) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#A quarter-turned ensemble holds the correct individual marks through multiple sets`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Prepare one yaw axis for the unit and member turns. A supplied member rotation bypasses conversion of its base heading. No mesh or mass is needed.
- Shape construction: The operation transforms an existing point and direction. It does not build a shape.
- Spatial queries: The member is identified by the caller. No spatial index, tie or pruning decision enters this composition.
- Coupling: `prepareFormationFrame` spaces and moves the design point. Apply the member offset as a direction, without spacing or translation. Compose unit turn, base rotation, member yaw and optional member tilt in that order.
- Numerical decisions: Keep presence discrete. Add displayed heading in degrees independently of quaternion tilt. No topology predicate decides a placement.
- Approximation: Retain the sampled pose law, including the tilted pivot. Compare the final position in a common frame and the shortest orientation angle including twist.

For U unit samples and N member placements, prepare the Y axis once instead of 1 + U times. Prepare U unit turns instead of N when N exceeds U. Independent rolled-deck and absent-member controls and work counts are pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The outer reader retains anchor and base heading. Each unit call shares one frame and turn across its members. Change the unit without rebuilding the base. Geometry needs fresh comparisons across changed offsets, rotations and undo.

- satisfied: false

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareRotateFormationLocalOffset

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareRotateFormationLocalOffset](../../src/internal/population-formation/prepareRotateFormationLocalOffset.ts) binds one Y-axis turn for member displacements. [prepareFormationFrame](../../src/internal/population-formation/prepareFormationFrame.ts) supplies the combined heading. Render’s [buildPopulation](../../../render/src/internal/formation-instancing/buildPopulation.ts) supplies the designed heading when its scene graph carries the motion.

The [public rotation case](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L102) exercises multiple headings. No current run establishes the frame or consumer results.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L102) is `src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#rotate and transform helpers apply rigid formation motion across axes and boxes`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Read only the heading and offset components. There are zero mass and model requests even for a repeated turn.
- Shape construction: A displacement has no faces or generating surface.
- Spatial queries: The origin is fixed by the caller. No witness or search is needed.
- Coupling: Compute both horizontal components from the original X and Z. Pass Y through without translation or spacing.
- Numerical decisions: Use [writeSineCosine](../../src/internal/binary64/binary64Operations/writeSineCosine.ts) for both coefficients. Reduce a heading modulo 360 if multiplication by π overflows. This does not establish representability of the final displacement.
- Approximation: The closed form has floating-point rounding. Compare the rotated basis and each final offset with independent quarter-turn and arbitrary-heading controls using the offset length as the reference extent.

For N offsets at one heading, one shared angle reduction during setup supplies both trigonometric values. Fresh setup per offset needs N reductions. Probes use neither trigonometry nor a new reduction. Geometry lacks a measured count and a current comparison after composition.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Only the two coefficients survive in the reader. A changed offset needs no new reader. A changed heading does. The public rotation case lacks counts across heading edits, retained-reader probes and undo. Geometry must compare those with fresh evaluations.

- satisfied: false

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareTransformFormationBounds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareTransformFormationBounds](../../src/internal/population-formation/prepareTransformFormationBounds.ts) encloses the transformed corners of the caller’s axis-aligned box. The returned bounds apply to the supplied state only. They do not certify motion between samples.

The transformed-corner case in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) enumerates eight corners under unequal spacing and tilt. No current consumer run establishes containment.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L840) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#formation controls compare all transformed corners and the low-detail fallback`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Prepare only distinct horizontal corner pairs. Accumulate extrema during transformation without a moved-corner list or six coordinate arrays. No model or mass is requested.
- Shape construction: An axis-aligned box needs only two extrema per coordinate. This operation emits no faces.
- Spatial queries: Extrema come from corner values without a search hierarchy. Check every transformed corner against the returned inclusive bounds, including collapsed dimensions.
- Coupling: Without tilt, yaw and spacing leave height independent of XZ. Evaluate the lower corners and translate the upper height directly. With tilt, evaluate both distinct heights for each horizontal pair.
- Numerical decisions: Use `Object.is` to preserve distinct signed-zero endpoints. Minima and maxima use binary64 component comparisons. No orientation predicate or outward pruning is introduced.
- Approximation: Retain the original corner arithmetic through `prepareFormationFrame`. No fitted radius or interpolated box replaces the extreme coordinates.

For H distinct horizontal pairs, H ≤ 4, expect H local conversions and H level transforms, against eight each for a full box. Tilt needs at most 2H transforms. Independent corner and allocation counts on level, tilted and degenerate boxes are pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Keep only the fixed local corners and heights across motion samples. A new state supplies one frame. Reprepare after a bounds, anchor or heading edit. Check undo and retained-reader independence against fresh enumeration.

- satisfied: false

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareTransformFormationPoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareTransformFormationPoint](../../src/internal/population-formation/prepareTransformFormationPoint.ts) carries one fixed designed world point through changing unit states. `prepareComposeFormationHeroTransform` uses this position before applying the hero’s own displacement.

The single and grouped corner comparison in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) uses a nonzero base heading. No independent current result is available.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L102) is `src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#rotate and transform helpers apply rigid formation motion across axes and boxes`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Convert the fixed point once with `prepareFormationFrame.local`. Only the current state and prepared point are needed at a probe. No geometry or mass is assembled.
- Shape construction: The point has no faces, joins or connectivity to construct.
- Spatial queries: Coordinates are supplied directly. No closest-point or containment test is performed.
- Coupling: Undo base yaw around the anchor in XZ. Apply separate lateral and depth scales, total yaw and translation. A supplied tilt rotates about the translated anchor.
- Numerical decisions: Preserve absolute Y during local conversion. [prepareFormationFrame](../../src/internal/population-formation/prepareFormationFrame.ts) subtracts the original anchor height and tilts the local offset before adding the translated pivot. This avoids cancelling a small offset against a distant world origin. No exact sign test controls this direct transform.
- Approximation: Evaluate the state without temporal interpolation. A tilted probe must retain the point’s lever arm about the pivot. Assess error against a local formation extent.

For F states one local conversion replaces F conversions under fresh setup. A grouped point comparison shares the transform helper and cannot prove the formula independently. Geometry still needs independent positions and operation counts.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The closure captures the local coordinates and fixed anchor frame. A point or anchor edit requires new preparation. State changes do not. Verify repeated reads, edits and undo against direct inverse-yaw and forward transforms.

- satisfied: false

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareTransformFormationPoints

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareTransformFormationPoints](../../src/internal/population-formation/prepareTransformFormationPoints.ts) binds one frame per unit state to move a group of world points. Render’s `prepareFormationSpacingOffset` consumes this reader for spacing corrections.

The transformed-corner control in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) exercises eight points with one tilted frame. Its result on this revision is unknown.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L102) is `src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#rotate and transform helpers apply rigid formation motion across axes and boxes`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Read spacing and translation once per frame. Share the yaw reader and translated pivot. No member model, volume or mass is requested.
- Shape construction: A group of point transforms preserves the caller’s topology. There is no face generation.
- Spatial queries: The group is supplied explicitly. No spatial lookup, node visit or primitive rejection is needed.
- Coupling: Each point has its own inverse base rotation and spacing. `prepareFormationFrame.at` shares total heading, scales and optional tilt across the group.
- Numerical decisions: Compute horizontal origin plus translation before adding each rotated coordinate. Keep Y in world coordinates until the optional pivot rotation. No branch needs an exact predicate.
- Approximation: No affine fit replaces the rotation sequence. Check unequal spacing and tilt against independent basis vectors and translated points in the same frame.

For N points under one state expect one total-heading preparation and one read of each spacing coefficient, versus N of each with separate setups. The present shared-helper comparison lacks independent error and work evidence.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The outer closure binds the anchor and base heading. Each inner closure retains one state’s coefficients. Confirm that an intervening state does not change earlier results and that undo matches a fresh group.

- satisfied: false

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareSampleFormationMotion

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareSampleFormationMotion](../../src/internal/population-formation/prepareSampleFormationMotion.ts) selects one formation for Render’s `buildPopulation`. The returned reader provides pose, arrangement selection and slot preparation. It samples declared cues without solving motion or contact.

The public cadence-order case in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) checks that ID order resolves tied pose starts. No same-revision result establishes all holds and reforms.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L102) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#A crowd can change the arrangement it stands in, not only its spacing`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Filter matching cues once. Prepare vector, heading, spacing and optional tilt readers per match. Record a layout pair only at an authored layout change. Pose sampling alone builds no terrain, mesh or mass.
- Shape construction: Preparing a layout reference does not construct a layout or emit geometry.
- Spatial queries: `prepareHeldFormationSegments` searches monotone prefix completion times. Spatial pruning does not apply to time selection.
- Coupling: Use one eased fraction for translation, facing, spacing, tilt and reform. A cue without a layout retains the prior arrangement. A new layout starts from the preceding completed target.
- Numerical decisions: Order by start then `compareCodeUnits`. Prefix maxima include both start and end, so an earlier active cue keeps priority through nested ends. Identity precedes the first start.
- Approximation: [prepareFormationCueRatio](../../src/internal/population-formation/prepareFormationCueRatio.ts) compares step times directly to the end. Continuous curves use `prepareEase` and halve the endpoints if the represented span overflows. Retain exact authored targets after completion. The supplied tilt follows the shorter quaternion arc. No new time fit is used.

With C matching cues, a probe uses at most floor(log2 C) + 1 midpoint reads for C ≥ 2 and none for C ≤ 1. A late linear scan visits C entries. Compare independent ordered sampling including ties, steps and exact ends. Current counts and error checks are pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader retains its own ordered segments and layout pairs. `sample` and the callable reader use the same selection. `prepareSlots` alone binds a design. Rebuild on cue edits and compare retained targets and arrangements after undo.

- satisfied: false

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.IFormationMotionReader.sample

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The `sample` member created by [prepareSampleFormationMotion](../../src/internal/population-formation/prepareSampleFormationMotion.ts) returns a motion and optional layout-pair index with its progress. This lets the renderer choose an arrangement without resolving the cue again.

[AutoMovieGeometryPopulationPublic.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts) compares a mid-cue sample with the callable pose reader and checks progress. No independent run establishes the paired output.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L102) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#A crowd can change the arrangement it stands in, not only its spacing`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Return the prepared identity or completed sample directly during holds. Active reads build the motion and arrangement together. They require no slot, model or mass work.
- Shape construction: An arrangement index selects a pair of declarations. No surface construction occurs.
- Spatial queries: One time search replaces separate pose and arrangement searches. It is independent of member count and has no spatial witness.
- Coupling: Use the same fraction for motion and the active reform. Hold an earlier completed arrangement through later cues without layouts. Return null before the first layout.
- Numerical decisions: Indices advance only on a new layout. Inclusive end selection returns a retained target, even at a tied boundary. No geometric predicate is required.
- Approximation: Keep discrete layout identity and interpolate only continuous fields. Sample an authored step on each side of its exact end. No frame-rate approximation enters the selection.

For C ≥ 2, expect one search with at most floor(log2 C) + 1 midpoints and one active ratio evaluation, versus two searches when pose and arrangement are resolved separately. A separate chronology control and measured counts remain pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The member closes over the timeline’s initial and retained records, without a last-time cache. Verify arbitrary seeks, edited layouts and undo against fresh chronology, including samples where only the index changes.

- satisfied: false

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.IFormationMotionReader.prepareSlots

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareReformSlots](../../src/internal/population-formation/prepareReformSlots.ts) binds the motion reader’s layout pairs to a population design. Render’s `buildPopulation` passes `rest` to the slot reader and uses `prepareMember` for reforming instances.

The arrangement case in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) covers a turned design on a slope. The changed preparation has no observed run.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L102) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#A crowd can change the arrangement it stands in, not only its spacing`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Bind the common world reader and design once. With no reforms return a constant member reader without allocating a layout-pair index. No member shape or mass is built.
- Shape construction: Layout preparation dispatches through `prepareLocalPopulationPoint`. Grid outlines, authored paths and scatter regions supply points. Explicit layouts need only their translations.
- Spatial queries: One terrain reader supplies the datum and member elevations. Layout search can include block selection, grid outline tests or seeded scatter separation. Count these separately from world height queries.
- Coupling: Index layout objects by identity. Only an unblocked design can share its reader with an identical whole-unit target. A blocked design must preserve each block’s seed and local index.
- Numerical decisions: Keep index zero for the design and pair order for cue indices. Distinguish a missing placement from an index of zero. There is no approximate layout equality.
- Approximation: Keep exact layout declarations and defer continuous interpolation to the member. Confirm that paths, outlines and terrain preserve the final positional tolerance.

For R reforms, index at most 2R references plus the unblocked design. Prepare one reader per distinct whole-unit layout and one design, counting a shared design once. Repeated linear identity searches can make quadratic comparisons. Counts and fresh-result comparisons are pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareFormationPositions` supplies both rest and member readers. `createPreparedLayouts` is local to this preparation. No session cache is installed. Geometry needs build counts for repeated layouts, changed block seeds, undo and unrelated appearance edits.

- satisfied: false

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.IFormationSlots.rest

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareFormationPositions](../../src/internal/population-formation/prepareFormationPositions.ts) implements `rest` for the design bound by `prepareReformSlots`. It accepts an optional direct reform, including a layout outside the sampled timeline. `preparePopulationSlot` also uses this path for unmodified positions.

[AutoMovieGeometryPopulationPublic.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts) compares slot zero with direct and mid-reform placement. No current result covers all fallback paths.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L102) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#A crowd can change the arrangement it stands in, not only its spacing`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Check the slot before reading the design. Reuse the designed coordinate for the same whole-unit layout. At progress zero skip target preparation. At one skip a distinct source when the destination exists. No mass or model build occurs.
- Shape construction: The layout supplies a point using its own dressing and block frame. No face is generated by the rest reader.
- Spatial queries: Apply the shared ground reader only after the local position is known. A missing datum returns the ungrounded transform. Compare stacked surfaces and off-ground points against exhaustive height selection.
- Coupling: Missing design raises a range error. A missing source falls back to the design and a missing destination retains that source. Equal source and target need no blend.
- Numerical decisions: Keep slot indices and seeded draws independent of query order. Progress zero and one are exact endpoint branches. No geometric tolerance decides a layout change.
- Approximation: `blendFormationPoint` computes a convex combination in local coordinates. Evaluating terrain at that point avoids interpolation of terrain heights across a ridge.

A read evaluates the design once and at most two distinct additional local layouts. The same-layout and zero-progress branches avoid redundant endpoint evaluations. Compare against explicit coordinates and ordered refusals. Counts for paths and scatters are pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The rest reader and member factory share the same layout readers. An extra layout is prepared on first use within this design. Rebinding after a design edit must preserve old readers and match fresh output after undo. No current run proves that behavior.

- satisfied: false

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.IFormationSlots.prepareMember

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The member factory in [prepareReformSlots](../../src/internal/population-formation/prepareReformSlots.ts) takes a slot and its supplied resting world point. Render’s `buildPopulation` passes the position produced for that slot. A null arrangement returns that point.

The public arrangement and unrelated-layout cases in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) and [AutoMovieGeometryPopulationPublic.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts) compare prepared and direct positions. Current results are pending.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L102) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#A crowd can change the arrangement it stands in, not only its spacing`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A timeline with no distinct target returns the resting point without drawing dressing or evaluating a layout. Otherwise prepare local points once per indexed layout for this member. Use the supplied resting point for index zero. Draw each required whole-unit dressing component once. No model or mass is built.
- Shape construction: Read existing layout positions. A missing target retains the source. A missing previous layout falls back to the design. No geometry is fabricated for a missing place.
- Spatial queries: Compute one grounded endpoint per available non-design layout. Null, equal and completed samples require no further ground query. Interior samples evaluate relief at the blended position.
- Coupling: Pair indices select local and settled entries directly. Block dressing uses its own seed and local slot. Whole-unit layout dressing shares the member’s deterministic ratios.
- Numerical decisions: Keep held and absent states separate from numeric coordinates. A zero progress value selects the source and one selects the destination. No approximate endpoint comparison is used.
- Approximation: Interpolate X, Y and Z before applying heading and ground. Do not interpolate grounded endpoints on curved terrain. Compare the final point in the formation frame.

For R pairs and D available distinct non-design layouts, expect D endpoint conversions against 2R per-pair conversions. An interior probe uses at most one conversion. Independent ground, dressing and missing-target controls and counts remain unverified.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The per-member closure retains point arrays and shares the pair table with other slots. It stores no traversal history. Check seeks across repeated layouts, changes to terrain or seed, and undo against fresh member readers.

- satisfied: false

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareSampleFormationSlotMotion

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareSampleFormationSlotMotion](../../src/internal/population-formation/prepareSampleFormationSlotMotion.ts) filters by formation and slot for a single sparse motion track. `prepareFormationSlotSegment` keeps the starting presence during a cue and the authored target from its end.

The tied-slot case in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) checks presence and identity against the batched reader. No same-revision result is available.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L881) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#formation controls share slot selection and retain tied cues by id`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Filter before constructing interpolators. Empty tracks return identity and a single cue uses direct comparisons without a completion array. Neither geometry nor mass contributes.
- Shape construction: The track describes displacement and rotation. No shape or topology is prepared.
- Spatial queries: Membership and ordered time selection operate on IDs, indices and seconds. Spatial pruning does not apply.
- Coupling: Blend offset, heading and optional tilt from the same eased ratio. Capture starting presence once. Preserve the exact target through the following gap.
- Numerical decisions: `compareFormationSlotCues` resolves equal starts by code-unit ID. `prepareHeldFormationSegments` preserves earlier active cues even when later cues end first. No sign predicate is introduced.
- Approximation: No interpolation is applied to membership or presence. Check offset, shortest rotation and presence at the start, just before the end and at the end.

For M source cues inspect each once plus relevant slot membership. With C matches, repeated probes inspect no source arrays and at most floor(log2 C) + 1 midpoints for C ≥ 2. A fresh scan repeats M visits. Measured counts and independent trajectory controls are pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each preparation retains only the selected timeline and borrowed end states. Recreate after changes to membership, timing, presence or endpoints. Compare fresh single-slot results and undo without using the batch reader as the only oracle.

- satisfied: false

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.prepareSampleFormationSlotMotions

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareSampleFormationSlotMotions](../../src/internal/population-formation/prepareSampleFormationSlotMotions.ts) prepares readers for Render’s `findSlotExceptions`. Selected members sharing a cue use one prepared interpolator. Unselected or untouched indices return identity.

The public slot-selection case in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) includes repeated slot IDs, two selected members and an omitted member. No current run establishes the read counts.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#L881) is `src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts#formation controls share slot selection and retain tied cues by id`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: An empty selection or cue list exits before indexing. Walk matching slot lists directly and suppress repeated membership at the current list tail. Prepare only touched tracks, without meshes or mass.
- Shape construction: Only cue references and interpolation state are shared. No model or shape is generated.
- Spatial queries: Index by requested slot number and cue identity. No spatial proximity, pruning or surface decision is involved.
- Coupling: Compare complete cue sequences by identity before sharing an ordered reader. Distinct sequences retain their own holds. `segmentOf` shares individual segments even when the surrounding tracks differ.
- Numerical decisions: Sort matching tracks by start then code-unit ID. Keep presence discrete and preserve target identity on completion. No exact geometric predicates are required.
- Approximation: Use the single-slot segment law. No interpolation between different members or time quantization is introduced.

For S selected slots and M input cues, expect M source visits instead of S × M for separate readers. Prepare one segment per distinct selected cue. S identical multi-cue tracks need one sort and one completion table instead of S. Count membership comparisons and retained references as well as input reads. Independent sparse and dense controls remain pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The request builds local maps for selected tracks and shared segments. The returned lookup uses prepared readers and the identity fallback. Verify later probes, membership edits and undo against independently ordered tracks and count untouched preparations.

- satisfied: false

# src/populationRuntime/AutoMovieGeometryPopulationFormation.ts#AutoMovieGeometryPopulationFormation.selectFormationLod

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[selectFormationLod](../../src/internal/population-formation/selectFormationLod.ts) selects the tier used by Render’s `showPopulationChunks` from projected diameter and the previous tier. The input contract supplies strictly descending pixel thresholds. An empty list throws.

The public hysteresis case in [AutoMovieGeometryPopulationPublic.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts) and the low-detail fallback in [AutoMovieGeometryPopulationFormation.test.ts](../../src/populationRuntime/AutoMovieGeometryPopulationFormation.test.ts) cover tier changes and list identity. No current run establishes threshold counts.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L62) is `src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#selectFormationLod applies deadband hysteresis across unrelated LOD lists and rejects empty lists`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One level needs no comparison. For larger lists search the thresholds and skip all tier-name reads when the previous tier is absent. No model build or mass work is requested.
- Shape construction: Return the selected record by identity. Building or simplifying its mesh belongs to a different operation.
- Spatial queries: The search is on ordered pixel thresholds. No geometric visibility estimate or spatial index enters selection.
- Coupling: Find the first reached level with the final level as fallback. If the previous name resolves, the finer of the two levels supplies the deadband. Unknown names leave the selection unchanged.
- Numerical decisions: An exact threshold is reached. Retain the previous finer level at the lower edge and switch to finer at the upper edge. These binary64 comparisons use no geometric sign predicate.
- Approximation: Use declared pixel thresholds and deadbands directly. Do not interpolate a tier or introduce a tolerance at a switch.

For L levels expect at most ceil(log2 L) threshold probes before hysteresis, against L for a linear miss. A previous tier may need L name comparisons and one boundary read. Compare list identity and both edges with independent first-match selection. Work counts and current results are pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The selector retains no previous state. Each call uses the caller’s list and prior name. Verify a changed threshold, reordered valid list and undo against a fresh scan, including a missing prior name.

- satisfied: false

