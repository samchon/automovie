# src/model/AutoMovieGeometryPartLaws.ts#AutoMovieGeometryPartLaws.bind

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[bindPartLaws](../../src/internal/part-laws/bindPartLaws.ts) takes a use, its draw and choices. It returns local measures with their units and consumes the equations before dependent shapes bind. A height between planes and a distance from a moved point use the same [equationRows](../../src/internal/model-runtime/equationRows.ts). A binding anchor that needs an unplaced body produces a finding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The empty case returns the input records. [bindLawNode](../../src/internal/part-laws/bindLawNode.ts) checks a condition before traversing expressions, saving every payload read on a disabled row.
- Shape construction: Both sides are frames. Neither a mesh nor its mass is needed.
- Spatial queries: A plane uses a signed projection and a distance uses a vector length. Neither requires a spatial index.
- Coupling: [solveUnknowns](../../src/internal/unknown-measures/solveUnknowns.ts) partitions by actual reads. Two independent blocks of sizes p and q require p² + q² dense coefficient slots instead of (p + q)², excluding constants. For a meeting with one slide and two turns, [isolatePartTurn](../../src/internal/part-laws/isolatePartTurn.ts) undoes the turns preceding the slide. In that frame the endpoint difference must equal the slide vector times the unknown. Eliminating its largest nonzero component leaves two equations of degree at most two in each half angle. Each [resultant](../../src/internal/part-laws/partPolynomial/projectQuadratics.ts) has degree at most eight, giving at most 64 pairs per revolution. The remaining component recovers the slide.
- Numerical decisions: [isolatePartMeasures](../../src/internal/part-laws/isolatePartMeasures.ts) eliminates slide constraints with exact fractions. [isolatePartConics](../../src/internal/part-laws/isolatePartConics.ts) projects two remaining distances onto each axis using a quadratic resultant. Sturm counts leave at most four roots per projection and sixteen possible pairs. Substitution rejects the mismatched coordinates (3, 3) and (4, 4) for x² + y² = 25 and (x + y)² = 49. [isolatePartTurn](../../src/internal/part-laws/isolatePartTurn.ts) keeps both half-angle charts, including the pole. The height 3 sin q + 4 cos q reaches 5 at a repeated root where signs alone miss contact. The two-arm case projects each end onto the other pivot's sphere.
- Approximation: [chartSign](../../src/internal/part-laws/isolatePartTurn.ts) bounds each signed monomial at the two extremes of its magnitude. It rejects incompatible angle pairs even when their spatial miss is below 1e-9 m. For a fixed target and a slide outside both turns, `reachPositions` isolates the squared length independently. The equation 3² + (4 − lift)² = 5² retains both 0 and 8 m when the half-angle tangent is one third. [bindPartLaws](../../src/internal/part-laws/bindPartLaws.ts) checks all original rows within 1e-9 metres or radians before [orderPartRoots](../../src/internal/part-laws/orderPartRoots.ts) compares the exact squared distances of the published coordinates normalized by their ranges. For a unit Y arm reaching (0, 2, 0), lifts 1 and 3 m require even and odd half-turn parity respectively. In [the binding cases](../../src/model/AutoMovieGeometryPartLaws.test.ts), a start of (1.9 m, 175°, 0°) selects (3 m, 180°, 0°) over the nearer lift. A separate height constraint removes that branch. A free axial turn, inseparable roots or a block outside these projections keeps the bounded result with an undecided finding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

In [solveUnknowns](../../src/internal/unknown-measures/solveUnknowns.ts) each numerical block retains its last rows and the values read by each equation. A trial can reuse a row only when all those inputs still agree, including signed zero. Each changed reading replaces its dependency list. For a chain with at most two incident equations per variable, moving one coordinate and restoring the previous one invalidates at most four equations. Packing the dense rows still visits the entire block. [leastRows](../../src/internal/unknown-measures/leastRows.ts) passes its last accepted rows back with the slopes only if they belong to that same iterate. No counts have run for these changes.

[bindPartLaws](../../src/internal/part-laws/bindPartLaws.ts) keeps dependency sets and prepared numeric equations local to one draw. Each axis projection retains its first row and stops reading new coefficients once it has a nonzero elimination polynomial. This takes at most two projections per input row, avoiding repeated elimination of each prefix. The returned use removes the solved rows on both the occurrence and definition. Rebinding that result builds zero equation systems. New inputs start with fresh measures and preserve the order of constraints within each component.

- satisfied: true

# src/model/AutoMovieGeometryPartLaws.ts#AutoMovieGeometryPartLaws.relations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[checkPartRelations](../../src/internal/part-laws/checkPartRelations.ts) resolves relative part, end, site and joint names against one assembled snapshot. It returns the active declarations and locates missing separation, plane clearance, height, containment and support in the original occurrence. These are measurements at declared or sampled poses.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: With no active row the reader builds zero poses. One explicit rest row needs one rest evaluation. The operation never aggregates mass.
- Shape construction: [prepareRelationThings](../../src/internal/model-relation/prepareRelationThings.ts) uses assembled solids. Only a drawing without a solid needs a mesh hull.
- Spatial queries: [checkModelRelations](../../src/internal/model-relation/checkModelRelations.ts) admits a pruned branch only with a certified separation or plane bound. A certified disjoint pair at zero required gap needs zero narrow measurements instead of at least one. [searchRelationWorst](../../src/internal/model-relation/searchRelationWorst.ts) keeps the first equal maximum in traversal order.
- Coupling: [prepareRelationKinematics](../../src/internal/model-relation/prepareRelationKinematics.ts) follows drivers and their dependent joints. Explicit pose lists replace the default pose domain.
- Numerical decisions: The measurement compares a signed miss to the rounding allowance at the reach of the two things. A sphere of radius 0.125 m centred at −1 m misses the floor by 1.125 m. No polynomial sign test is required.
- Approximation: End combinations and seven interior positions on each moving axis are the declared samples. No interpolation extends a verdict between them.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[checkPartRelations](../../src/internal/part-laws/checkPartRelations.ts) builds one path index on first part access and calls [checkModelRelations](../../src/internal/model-relation/checkModelRelations.ts) once for the active rows. Repeated part keys share the same features. Rest and single-driver poses share one reader within the request. The next snapshot starts without retained poses. Per-row findings restore declaration order after the shared search.

- satisfied: true

# src/model/AutoMovieGeometryPartLaws.ts#AutoMovieGeometryPartLaws.fits

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[resolvePartFits](../../src/internal/part-laws/resolvePartFits.ts) resolves named solids and returns their permitted overlap in metres. A stated allowance stays fixed through the poses and takes the uniform size of its occurrence. A contact direction measures one at rest, on the sized solids, in the first member's axes. [checkPartFits](../../src/internal/part-laws/checkPartFits.ts) checks each limited pair through its poses. Findings retain the pair, failed pose and excess. The assembly reads the same resolution for the overlaps of its built scene.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: An unlimited fit prepares zero poses. The first depth limit prepares one reader and checks rest. Neither case builds mass tables.
- Shape construction: [contactFitDepth](../../src/internal/model-runtime/contactFitDepth.ts) projects placed solids without remeshing them. A depth given in metres skips both projections.
- Spatial queries: [prepareRelationKinematics](../../src/internal/model-relation/prepareRelationKinematics.ts) rejects disjoint swept boxes only on a positive certified lower bound. This saves every sampled separation for that pair. Otherwise [prepareRelationApart](../../src/internal/model-relation/prepareRelationApart.ts) measures signed solid distance at the requested samples.
- Coupling: Only drivers of the two things and their dependencies participate. The first maximum in the ordered search determines the witness.
- Numerical decisions: Signed distance −0.375 m at an allowance of 0.125 m gives 0.25 m excess. Rest projections use a common origin and keep the rounding tail of each extremum. No polynomial predicates are needed.
- Approximation: The rest allowance is constant over the samples. The search makes no continuous-contact estimate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[resolvePartFits](../../src/internal/part-laws/resolvePartFits.ts) builds a path index at the first declared fit and prepares rest projections only for contact depths. All limited pairs share one [partModelRecord](../../src/internal/model-compiler/partModelRecord.ts), part resolver and pose reader, which [checkPartFits](../../src/internal/part-laws/checkPartFits.ts) prepares at the first of them. A fresh request reads the current placements and limits. The built scene and the fits product each resolve the declarations for themselves, so a contact depth is measured once for each, and no fitted depth survives outside the returned product.

- satisfied: true

# src/model/AutoMovieGeometryPartLaws.ts#AutoMovieGeometryPartLaws.frictions

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[partFrictions](../../src/internal/part-laws/partFrictions.ts) resolves measured material pairs by part path. It preserves their sources and the other valid pairs when a coefficient fails. Pair selection during contact belongs to Physics.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the named friction tables bind. No active table means zero part lookups or coefficient evaluations.
- Shape construction: Coefficients require no mesh, solid or mass.
- Spatial queries: [prepareLawPaths](../../src/internal/part-laws/prepareLawPaths.ts) resolves names by path segments, with zero spatial probes.
- Coupling: [checkFriction](../../src/internal/model-runtime/checkFriction.ts) compares each kinetic value with its own static limit and rejects duplicate materials in declaration order.
- Numerical decisions: Direct comparisons admit equality and zero. A kinetic value of 1 exceeds a static value of 0.7 by 0.3. No exact predicate is needed.
- Approximation: The result retains each bound coefficient directly. No fitted material response enters the table.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[projectPartRows](../../src/internal/part-laws/projectPartRows.ts) binds a target's list once for all matching cells. A list of p pairs covering n cells needs p bindings instead of np. Each projection reads current choices and features into one local index and returns its own keyed table.

- satisfied: true

# src/model/AutoMovieGeometryPartLaws.ts#AutoMovieGeometryPartLaws.beams

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[partBeams](../../src/internal/part-laws/partBeams.ts) binds tapered branch or stalk dimensions, elastic constants, damping and exposed area in SI units to assembled part ids. It leaves wind response to the motion calculation.

[assembleTopology.ts](../../src/internal/model-compiler/assembleTopology.ts) records each generated stem under its final part id. [partBeams.ts](../../src/internal/part-laws/partBeams.ts) applies valid measurements on demand through the same law for [retained publications](../../src/internal/model-runtime/installModel.ts) and [Compiler queries](../../../compiler/src/internal/session/part-model/registerPartModelQueries.ts). [scatterLeaf.test.ts](../../src/internal/model-compiler/scatterLeaf.test.ts) checks a published reference both ways. With a missing length, negative density, infinite area and unit damping, the reader reports all four fields in declaration order and returns the generated row.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: An absent stem table triggers zero expression reads. Each resolved declaration binds once, independent of copy count.
- Shape construction: The beam parameters already give length and both radii. No geometry or inertia reconstruction is needed.
- Spatial queries: Only occurrence names select the affected parts. No support or distance probes are used.
- Coupling: [bindPartBeam.ts](../../src/internal/part-laws/bindPartBeam.ts) reads each expression in the declared scope and the unit of its field. A row shares successful arithmetic. Each failed field keeps its own path.
- Numerical decisions: Direct interval checks require positive lengths, stiffness and density, allow zero exposed area and drag, and exclude damping at zero or one. No determinant or root sign is required.
- Approximation: The product uses the scaled measurements directly, without interpolation or a fitted taper.

[scatteredForm.ts](../../src/internal/model-pattern/scatteredForm.ts) attaches the element's one-sided area. [finishPartLaws.ts](../../src/internal/part-laws/finishPartLaws.ts) records the local scale and [assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts) composes it with enclosing scales. [bindPartBeam.ts](../../src/internal/part-laws/bindPartBeam.ts) applies the combined factor to lengths and its square to area, and rejects unrepresentable values. In [scatterLeaf.test.ts](../../src/internal/model-compiler/scatterLeaf.test.ts), a cube of side 4 m gives 48 m², half its surface area. A 3 m declared length takes precedence while the generated 4 m length stays intact. Factors 3 and 2 turn a declared 2 m length, 0.25 m and 0.125 m radii and 0.5 m² area into 12 m, 1.5 m, 0.75 m and 18 m². The material constants stay unchanged.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[projectPartRows](../../src/internal/part-laws/projectPartRows.ts) builds one path index on demand. Copies of one declaration share its bound beam. A later snapshot uses its own dimensions and feature paths. Repeating the binding for n copies would evaluate the same expressions n times.

[projectPartRows.ts](../../src/internal/part-laws/projectPartRows.ts) returns the original generated table when no override succeeds. The first valid row copies it once and writes each selected id directly. In [scatterLeaf.test.ts](../../src/internal/model-compiler/scatterLeaf.test.ts), 1, 8 and 16 copies read the declared length zero times at assembly and once at projection. They share the bound row and leave generated areas unchanged. The retained reference case checks table identity on refusal, compares rows and ordered findings with a fresh assembly through an edit and undo, and fails on any form build during insertion.

- satisfied: true

# src/model/AutoMovieGeometryPartLaws.ts#AutoMovieGeometryPartLaws.acoustic

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[partAcoustic](../../src/internal/part-laws/partAcoustic.ts) returns the root body's impact class, material constants or measured modes. A child surface cannot replace the body's description. Frequency synthesis belongs to the mixer.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A named class reads no modes. A measured spectrum checks each mode once and reports every invalid parameter.
- Shape construction: The declared class needs zero shape builds or mass aggregations.
- Spatial queries: Root ownership follows the occurrence path. No spatial index or geometry probe is needed.
- Coupling: Frequencies, decay times and gains validate independently. There is no inverse acoustic solve.
- Numerical decisions: Direct comparisons require positive frequency, decay and contact duration. A silent mode may have zero gain. No exact predicate is needed.
- Approximation: The result passes through the declared spectrum, preserving order and values without resampling.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[partAcoustic](../../src/internal/part-laws/partAcoustic.ts) stops at the first root declaration and otherwise reads the snapshot's existing class. A single root lookup and single traversal need no prepared spectrum or cross-request cache. A change of class replaces the input to the next read.

- satisfied: true
