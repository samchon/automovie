# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.admitContourEvents64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A loft must know which saved events it can use before it joins any section. [admitContourEvents64](../../../src/internal/curve/engineCurve/admitContourEvents64.ts) copies the events of any contour document and gives a reason for each defective one. [prepareContourDocument64](../../../src/internal/curve/engineCurve/prepareContourDocument64.ts) calls it for every loft that Recovery's `reconstructRecoveryWalls` realizes. The public operation calls the same function. A missing bracket returns an error with the address of the event and no value.

`src/internal/curve/engineCurve/admitContourEvents64.test.ts#refuses globally a bracket that names no saved section` and `src/internal/curve/engineCurve/admitContourEvents64.test.ts#quarantines locally each defective declaration` check the global refusal with its address and the local reasons. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Admission reads names, brackets and participants only. It builds no shape and sums no mass, while a loft of the same document emits faces.
- Shape construction: Reviewed, not applicable. The result is a list of events, and no contour point is read.
- Spatial queries: Reviewed, not applicable. Incidence follows declared section addresses. A distance could join loops that the document keeps apart.
- Coupling: Reviewed and applied. Events depend on each other only through a shared bracket or a repeated name. A conflict therefore removes only its participants.
- Numerical decisions: Reviewed. Every decision compares names or ordinals, so no sign or tolerance is involved. For S sections and E events, one map of sections gives at most S + E section visits. A scan per event needs up to S times E.
- Approximation: Reviewed, not applicable. Nothing is sampled or fitted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Document preparation passes the section map that it has built, so a loft indexes its sections once. A direct call builds the map itself. The name counts are built once per call and dropped with it. The source keeps no state between calls, so an edited and restored event list takes the same path as a fresh one. No shape or mass input is read.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.admitContourIntervals64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The caller states which loops continue across each gap between neighbouring sections. [admitContourIntervals64](../../../src/internal/curve/engineCurve/admitContourIntervals64.ts) returns the usable groups per gap and marks the others with a reason. [planContourSlabs64](../../../src/internal/curve/engineCurve/planContourSlabs64.ts) calls it for Recovery's walls and for any other loft with stated intervals. The rules concern section order and loop names, so a tube and a branching wall use the same path.

`src/internal/curve/engineCurve/admitContourIntervals64.test.ts#keeps a declared group and marks an undeclared pair unprocessed`, `src/internal/curve/engineCurve/admitContourIntervals64.test.ts#refuses every group sharing a local loop` and `src/internal/curve/engineCurve/admitContourIntervals64.test.ts#marks a repeated interval unprocessed` check that a defect stays in its gap. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The result is a map of groups. No contour is evaluated, and no face or mass is computed.
- Shape construction: Reviewed, not applicable. Declarations are copied into groups without a shape.
- Spatial queries: Reviewed, not applicable. A stated interval fixes the partners, so no nearest section is searched.
- Coupling: Reviewed and applied. Groups are independent unless they name the same loop. A shared loop refuses only the groups that name it.
- Numerical decisions: Reviewed. Section coordinates are compared for equality and order only. [admitContourBrackets64](../../../src/internal/curve/engineCurve/admitContourBrackets64.ts) indexes the S cuts once and looks up each of I intervals twice, which is S + 2I visits. A search per interval visits up to 2SI.
- Approximation: Reviewed, not applicable. No correspondence is guessed from samples.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call builds one ordinal index and reads it for every interval. The planner calls this function once per document and hands the groups on. Nothing outlives the call, so an edit and its undo cannot leave an old group behind.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.assertCurve64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[assertCurve64](../../../src/internal/curve/engineCurve/assertCurve64.ts) admits a cubic path, a Bernstein path or an analytic oval before anything evaluates it. Two production paths need it. [readLocalHermitePathKnots](../../../src/internal/local-hermite-field/readLocalHermitePathKnots.ts) admits the paths of a Hermite field, and [tessellateContour64](../../../src/internal/loft/engineContourLoftCurves64/tessellateContour64.ts) admits each ring of a loft. [assertCurveBoundary64](../../../src/internal/curve/engineCurve/assertCurveBoundary64.ts) and [evaluateCurve64](../../../src/internal/curve/engineCurve/evaluateCurve64.ts) use the same guard.

Its limits follow from the representation. A width must advance the running phase, a rational weight must be positive and an axis must have unit length within 64 machine epsilons.

`src/internal/curve/engineCurve/assertCurve64.test.ts#checks an analytic oval's radii and orthonormal axes` and `src/internal/curve/engineCurve/assertCurve64.test.ts#checks Bernstein degrees, weights and the rational control cache` check the refusals of each kind. `src/internal/curve/engineCurve/assertCurve64.test.ts#admits a hybrid piece only with a unit axis and coefficients along it` refuses a hybrid piece with a scaled axis. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The guard reads n widths once for n spans. The internal function returns their sum, so a caller that needs the whole phase reads none again. It builds no shape and sums no mass.
- Shape construction: Reviewed, not applicable. Only the declaration is read.
- Spatial queries: Reviewed, not applicable. Controls are read in declared order.
- Coupling: Reviewed and applied. Widths couple through the running sum and are checked in one pass. Every coefficient is checked by itself.
- Numerical decisions: Reviewed and applied. A width is refused when it does not change the running sum, which is an exact comparison. A cached rational control may differ from its quotient by 32 machine epsilons, more than one rounded division can cause.
- Approximation: Reviewed, not applicable. The guard changes no coefficient.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A caller may pass a probe, and the same pass then selects the active span. `readLocalHermitePathKnots` and `assertCurveBoundary64` keep the returned sum instead of adding the widths again. The guard stores nothing on the curve. It reads the current widths on every call, including those after the selected span, so an old selection cannot admit an edited curve.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.assertCurveBoundary64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A closed section used as a patch boundary needs a name, a full turn, millimetres and one derivative span per curve span. An ordinary curve need not have these. [publishCurveParentBoundary](../../../src/internal/curve/publishCurveParentBoundary.ts) requests the check before it publishes the boundary of a parent section. The rules name no body part and no asset.

`src/internal/curve/engineCurve/assertCurveBoundary64.test.ts#refuses a mismatched name, open section, foreign unit or partial turn` and `src/internal/curve/engineCurve/assertCurveBoundary64.test.ts#refuses a derivative field of another span count` check each rule. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The check reads n widths for n spans because [assertCurve64](../../../src/internal/curve/engineCurve/assertCurve64.ts) returns their sum. The former second sum read 2n. No shape or mass is computed.
- Shape construction: Reviewed, not applicable. The guard builds no patch.
- Spatial queries: Reviewed, not applicable. Names and counts decide.
- Coupling: Reviewed. The widths are coupled only through their sum. The other rules are independent.
- Numerical decisions: Reviewed. The sum must equal one exactly, which is stricter than the tolerance of a normalized chart. The returned sum adds the same widths in the same order as before.
- Approximation: Reviewed, not applicable. The guard compares the number of derivative spans and makes no claim about their continuity.

`src/geometry/curve/AutoMovieGeometryCurve.test.ts#verifies Batch 11 work counts, lazy sampling, extreme scales, and edit/undo parity for remaining Curve operations` requires n width reads, which a second sum exceeds. `src/internal/curve/engineCurve/assertCurveBoundary64.test.ts#refuses a mismatched name, open section, foreign unit or partial turn` includes sums one representable value below and above one turn. Both passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Curve admission runs once inside this guard, and its sum serves the full-turn check. The guard keeps nothing after it returns. A removed derivative span is refused on the next call even when every point is unchanged, because the count is read again.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.bicubicAtlasPlan64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[tessellateBicubicAtlas64](../../../src/internal/curve/engineCurve/tessellateBicubicAtlas64.ts) asks for the cells that keep each patch within a stated distance. [bicubicAtlasPlan64](../../../src/internal/curve/engineCurve/bicubicAtlasPlan64.ts) answers for the surfaces of Recovery and Render alike. The depth of a cell follows from its second derivatives and the tolerance. No patch name or model enters the decision.

`src/internal/curve/engineCurve/bicubicAtlasPlan64.test.ts#plans one whole cell per affine patch and keeps its controls` and `src/internal/curve/engineCurve/bicubicAtlasPlan64.test.ts#keeps every triangle within the tolerance of a bump, in any direction and size` use a plane and an unrelated bump. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. V visited cells need V derivative bounds. A patch that qualifies whole needs one, where a forced first split needs three. Planning emits no face and sums no mass.
- Shape construction: Reviewed and applied. The planner takes each stated side from [prepareBicubicAtlasBoundary64](../../../src/internal/curve/engineCurve/prepareBicubicAtlasBoundary64.ts) and restricts only sides without a stated curve. B stated sides therefore cost B restrictions, where a second restriction in the planner made 2B.
- Spatial queries: Reviewed, not applicable. Cells are refined by an error bound, and nothing is searched in space.
- Coupling: Reviewed and applied. Patches share only the cell budget. Each patch is otherwise planned alone.
- Numerical decisions: Reviewed and applied. A cell qualifies when its rounded-up bound is at most the tolerance. A flat control net is recognized exactly and reports zero.
- Approximation: Reviewed and applied. For any triangle with corners on the unit cell, the mean square offset in each parameter is at most 1/4. The distance to the patch is therefore at most Muu/8 + Muv/4 + Mvv/8. [boundBicubicSecondDerivatives64](../../../src/internal/curve/boundBicubicSecondDerivatives64.ts) rounds that sum upward. Below the normal range it adds two least magnitudes per term, because a length and its quarter each round by up to half of one. [prepareBicubicRounding64](../../../src/internal/curve/engineCurve/prepareBicubicRounding64.ts) adds the rounding of the halvings and published corners. A curved patch whose tolerance lies below that rounding ends at the cell budget with a diagnostic.

`src/internal/curve/boundBicubicSecondDerivatives64.test.ts#bounds the exact terms from above, within their rounding, at every size and offset` compares the bound with exact terms. `src/internal/curve/engineCurve/bicubicAtlasPlan64.test.ts#reports no error for a flat patch at any place, and never accepts a curved one below its rounding` checks both ends of the decision. `src/internal/curve/engineCurve/bicubicAtlasPlan64.test.ts#restricts each side of a patch once, whether its curve is stated or its own` checks the planned grid and bounds the reads of each stated interval. All three passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The restricted sides pass from preparation to planning in a map that lives for one call. A child cell halves its parent's net and does not return to the source patch. The stream that consumes the plan makes it once. All inputs are arguments, so a restored tolerance or control gives the same plan as a fresh call.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.bicubicAtlasRegistry64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Neighbouring patches must share the points of a common side even when they refine it differently. [tessellateBicubicAtlas64](../../../src/internal/curve/engineCurve/tessellateBicubicAtlas64.ts) requests [bicubicAtlasRegistry64](../../../src/internal/curve/engineCurve/bicubicAtlasRegistry64.ts) between planning and emission. Sides meet by their declared authority, in either direction. No scene, material or motion takes part.

`src/internal/curve/engineCurve/bicubicAtlasRegistry64.test.ts#registers four edges and four corner points for each independent patch` and `src/internal/curve/engineCurve/bicubicAtlasRegistry64.test.ts#shares the edge and the two corners of a common control column` check separate and joined patches. `src/internal/curve/engineCurve/bicubicAtlasRegistry64.test.ts#joins one whole side to two half intervals, in either direction, at the phases of all three` checks a coarse side beside two finer ones. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. C retained cells are visited C times to collect the parameters of all four sides and the coarse cells. Four side filters and a separate coarse filter visit them 5C times. Registration makes no face and sums no mass.
- Shape construction: Reviewed and applied. A side of k consecutive cells registers k + 1 parameters, where two ends per cell would register 2k. Positions are shared by boundary point, and render vertices are shared by normal fan.
- Spatial queries: Reviewed, not applicable. Authority and control identity decide which sides meet. Closeness never does.
- Coupling: Reviewed and applied. Only sides of one authority contribute to its set of phases. With at most two sides, no part of the edge can have three owners. [partition](../../../src/internal/curve/engineCanonicalBoundary64/partition.ts) counts simultaneous owners only for larger groups.
- Numerical decisions: Reviewed and applied. [phase](../../../src/internal/curve/engineCanonicalBoundary64/phase.ts) keeps each affine phase as an exact dyadic number. Ordering compares rounded values first and exact integers only on a tie, so the order is exact.
- Approximation: Reviewed. Registration keeps every cell bound. It adds no interpolation, because a shared point is evaluated from its authority at the registered phase.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One stream builds one registry from one plan, and every chunk borrows both. `lastUses` names the last patch that covers each exact boundary phase, taking the latest among sides that share a corner. The emitter releases a point after that patch, so a partial interval that ended earlier does not hold it.

`src/internal/curve/engineCurve/bicubicAtlasRegistry64.test.ts#builds once per stream and releases boundary points after their last patch` compares patch name reads with one pass through each stage. Between chunks of one patch it finds three live corners. After a patch finishes it finds just the two shared corners for adjacent patches and none for independent patches. The corrected case passed. The registry belongs to the stream, so an edited atlas always gets a fresh one.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.bicubicAtlasVertex64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[emit](../../../src/internal/curve/engineCurveBicubicAtlasEmit64/emit.ts) requests one render vertex per patch sample from [bicubicAtlasVertex64](../../../src/internal/curve/engineCurve/bicubicAtlasVertex64.ts). The vertex carries a position in metres, a normal and the identity that lets a neighbour reuse it. Two patches can share the position and keep different normals across a crease.

`src/internal/curve/engineCurve/bicubicAtlasVertex64.test.ts#emits an interior vertex from the jet in metres under its patch identity` and `src/internal/curve/engineCurve/bicubicAtlasVertex64.test.ts#places a corner at its control under the identity of that control` check both kinds of sample. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The jet is evaluated only when the sample has no vertex yet. A patch grid of k by k cells makes (k + 1)² evaluations, where one per triangle corner makes 6k².
- Shape construction: Reviewed and applied. One vertex serves every face of the same position and normal fan. A crease adds one vertex per fan.
- Spatial queries: Reviewed, not applicable. A vertex is found by identity and exact phase.
- Coupling: Reviewed. Samples depend on each other only through the shared boundary point and the current chunk.
- Numerical decisions: Reviewed. A normal comes from the two partials of the jet. A normal whose length vanishes or overflows is published as zero and counted. An overflowed position throws.
- Approximation: Reviewed. The vertex is the jet at its own parameter, with no interpolation. The bound of the surrounding cell covers the faces.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A repeated sample returns the stored index. `src/internal/curve/engineCurve/bicubicAtlasVertex64.test.ts#returns the one vertex of a repeated sample` checks that index and passed on this source. The maps belong to the stream that passes them in. Position roots and normal fans are dropped at their registered last use, and a new stream starts with empty maps.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.compileNormalizedPhases64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A piecewise path states relative widths, and its readers need the cumulative boundaries. [readLocalHermitePathKnots](../../../src/internal/local-hermite-field/readLocalHermitePathKnots.ts) requests them for Hermite fields. Recovery's `normalizeRecoveryOpenPath` requests them for open section paths. The grid tessellation uses the same helper, [admitNormalizedPhases64](../../../src/internal/curve/engineCurve/admitNormalizedPhases64.ts), and returns the refusal instead of throwing.

`src/internal/curve/engineCurve/compileNormalizedPhases64.test.ts#accumulates the knots and pins the last to exactly one` and `src/internal/curve/engineCurve/compileNormalizedPhases64.test.ts#refuses widths that miss one turn` check the table and the refusal. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The function reads n widths for n + 1 boundaries. Summing every prefix anew reads n(n + 1)/2. No shape or mass is computed.
- Shape construction: Reviewed, not applicable. The result is a parameter table.
- Spatial queries: Reviewed, not applicable. Boundaries are written in order.
- Coupling: Reviewed. Each boundary depends on the one before it, so one forward pass is enough.
- Numerical decisions: Reviewed and applied. A width that does not advance the running sum is refused by exact comparison. The last sum may miss one by 64n machine epsilons, which exceeds the rounding of n additions of a sum near one.
- Approximation: Reviewed. The last boundary becomes one, which changes the last width by at most that same tolerance. A last interval that this step would close is refused.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each caller builds one table per path and reads it for all later lookups. The function keeps no table itself. An edited width therefore reaches every later boundary in the next call, and the restored widths give the first table again.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.computeContourNormals64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A mesh without its own normals needs one direction per vertex. Recovery's `reconstructRecoveryWalls` requests them for its walls, and [tessellateContourLoft64](../../../src/internal/curve/engineCurve/tessellateContourLoft64.ts) requests them for every loft. [computeContourNormals64](../../../src/internal/curve/engineCurve/computeContourNormals64.ts) reads only positions and triangles.

`src/internal/curve/engineCurve/computeContourNormals64.test.ts#weights faces by area before normalizing` checks that a large face counts for more than a small one. `src/internal/curve/engineCurve/computeContourNormals64.test.ts#keeps a zero vector where opposite faces cancel` checks exact cancellation. `src/internal/curve/engineCurve/computeContourNormals64.test.ts#keeps the exact direction where areas nearly cancel and where edges of any size meet` checks near cancellation and mixed sizes at one vertex. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. V vertices are read once and F triangles once, with F cross products. A separate product per corner needs 3F. The mesh is given, so no shape is built and no mass is summed.
- Shape construction: Reviewed. The mesh is unchanged. Area vectors are summed before the one normalization per vertex.
- Spatial queries: Reviewed, not applicable. Triangle indices give the incident faces. A search by position could join sheets that only touch.
- Coupling: Reviewed. Faces couple only through a common vertex, by addition.
- Numerical decisions: Reviewed and applied. The rounded sum of k faces is off by at most 16 + 4k half units of the summed products of largest edge components. A vertex whose sum is not at least 2^24 times that bound is summed again in exact integers. A vertex with an edge outside 2^-459 to 2^493 is summed in the same way. A normal is therefore zero only when the exact sum is zero. The second pass reads the triangles once more, only when such a vertex exists.
- Approximation: Reviewed. Rounding turns a direction by at most half a unit of a binary32 normal. The function describes the given faces and claims nothing about a smooth surface.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call copies the coordinates once and uses them for both passes. `src/internal/curve/engineCurve/computeContourNormals64.test.ts#reads each triangle corner once without duplicate base-vertex fetches or tuple allocations (NM79)` limits those reads and passed on this source. The loft computes normals once, after its last face. Nothing is kept between calls, so a reversed face and its undo give fresh sums.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.evaluateBernstein64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[evaluateBernstein64](../../../src/internal/curve/engineCurve/evaluateBernstein64.ts) takes the coefficients of one Bernstein piece and a parameter from zero to one. It returns the point and its derivative at that parameter. This is binary64 math on a static curve, so Geometry owns it.

One operation serves polynomial pieces of any degree, rational pieces such as conic arcs, and pieces that are rational across an axis and polynomial along it. The coefficients name no part or model. A weight must be positive because the denominator must not vanish. An axis must have unit length because its row counts millimetres along it.

`src/internal/curve/engineCurve/evaluateBernstein64.test.ts#evaluates a polynomial piece and its derivative per unit t`, `src/internal/curve/engineCurve/evaluateBernstein64.test.ts#applies the quotient rule to a rational piece` and `src/internal/curve/engineCurve/evaluateBernstein64.test.ts#evaluates a hybrid piece on its own polynomial row along any axis` check the three kinds. The earlier pass predates this change.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One reduction of degree d makes d(d + 1)/2 interpolations per channel and yields value and derivative. A separate derivative polynomial adds d(d − 1)/2. No shape or mass is computed.
- Shape construction: Reviewed. The result is one point and one tangent from [evaluateAdmittedBernstein64](../../../src/internal/curve/engineCurve/evaluateAdmittedBernstein64.ts). No polyline is made.
- Spatial queries: Reviewed, not applicable. The parameter selects the coefficients.
- Coupling: Reviewed. Rational channels couple only through the common weight. The quotient rule uses the weight and its rate from the same reduction.
- Numerical decisions: Reviewed and applied. Interpolation between coefficients of one sign cannot cancel, and positive weights keep the denominator positive. When a row overflows, the reduction repeats on scaled coefficients. A result that binary64 cannot hold is refused.
- Approximation: Reviewed, not applicable. The generating law itself is evaluated, without a fit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A single evaluation makes no preparation worth keeping. Its working rows belong to the call, so a nested read cannot change them. `src/internal/curve/engineCurve/evaluateBernstein64.test.ts#nested Bernstein reads leave the outer control rows intact` covers this case. Its earlier pass predates this change. A changed and restored weight is read again each time.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.prepareBernstein64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareBernstein64](../../../src/internal/curve/engineCurve/prepareBernstein64.ts) takes the coefficients of a polynomial, rational or hybrid Bernstein piece and returns a reader for its point and derivative per local parameter. Geometry owns this static curve calculation for any degree and axis. It needs neither an enclosing model nor a phase chart.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. [assertBernstein64](../../../src/internal/curve/engineCurve/assertBernstein64.ts) checks degree, domain, weights, cache and axis before returning a reader. Each read checks its own local parameter. Reduction supplies both requested quantities.
- Shape construction: Reviewed. An evaluation constructs two triples and no tessellation.
- Spatial queries: Reviewed. The caller selects the piece and local parameter directly.
- Coupling: Reviewed. Rational coordinates share one denominator and derivative. The scalar axis row has its own degree.
- Numerical decisions: Reviewed and applied. [evaluateAdmittedBernstein64](../../../src/internal/curve/engineCurve/evaluateAdmittedBernstein64.ts) reduces each row in the same order as a single read, with the same scaled retry, quotient checks and refusal of unrepresentable results.
- Approximation: Reviewed. The reader evaluates the generating coefficients directly at each requested parameter.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One private copy preserves the admitted weights and coefficients across reads. The reader shares no working rows or result triples between calls. For q queries of a degree d rational piece, the d + 1 weights and optional cached quotients undergo one admission pass instead of q. Each query still needs its own reduction. A caller editing the piece prepares a new reader.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.evaluateCurve64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[evaluateCurve64](../../../src/internal/curve/engineCurve/evaluateCurve64.ts) takes a declared curve and a phase in the unit of that curve. It returns the point there and the tangent per phase unit. This is a static query of a shape, so Geometry owns it.

The curve may be a cubic path, a path of Bernstein pieces or an analytic oval, in any plane or in space. The operation answers one sample and admits the curve for it. The loft and the Hermite field read many samples of one curve and prepare its spans instead. At a seam the following piece answers, which is a rule of the phase and not of a model.

`src/internal/curve/engineCurve/evaluateCurve64.test.ts#selects the following piece at a seam and the last at the end`, `src/internal/curve/engineCurve/evaluateCurve64.test.ts#selects the following Bernstein piece at a normalized seam` and `src/internal/curve/engineCurve/evaluateCurve64.test.ts#evaluates an analytic oval and its turn derivative` check the three kinds. The earlier pass predates this change.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Admission reads n widths and selects the active piece in the same pass. A separate search reads up to n more. Only that piece is evaluated. No shape or mass is computed.
- Shape construction: Reviewed. The result is one point and one tangent.
- Spatial queries: Reviewed, not applicable. The phase selects the piece. A seam belongs to the following piece, and only the last piece includes its end.
- Coupling: Reviewed. The local parameter and the tangent use the width of the same piece.
- Numerical decisions: Reviewed. The seam choice is an exact comparison. A tangent that overflows, or becomes zero through the division by the width, is refused.
- Approximation: Reviewed, not applicable. The oval and the Bernstein piece are evaluated by their own laws.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The selected piece is admitted once and goes to [evaluateAdmittedBernstein64](../../../src/internal/curve/engineCurve/evaluateAdmittedBernstein64.ts), which admits nothing again. The sine and cosine buffer now belongs to the call, where a buffer of the module used to be shared. The function therefore holds no state, and restored widths give the first result.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.prepareCurve64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareCurve64](../../../src/internal/curve/engineCurve/prepareCurve64.ts) takes a cubic path, Bernstein path or analytic oval and supplies a reader of the point and tangent per phase unit. Geometry owns the static chart and its derivatives. The caller chooses the phases independently of any schedule or motion.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. [assertCurve64](../../../src/internal/curve/engineCurve/assertCurve64.ts) admits every piece once and records the ends in the width pass. A sample of n pieces takes at most ceil(log₂ n) boundary comparisons to locate its piece. An oval takes no search.
- Shape construction: Reviewed. [evaluateCurvePhase64](../../../src/internal/curve/engineCurve/evaluateCurvePhase64.ts) evaluates only the selected piece or the analytic oval.
- Spatial queries: Reviewed. The ordered phase ends give the first end strictly after the query, except that the final end belongs to the last piece.
- Coupling: Reviewed. Local position and tangent scaling both use the declared width. Subtracting two rounded ends could change that width.
- Numerical decisions: Reviewed and applied. Both readers sum widths in declaration order, including the check that each width advances the sum. Both select local 1 at the terminal endpoint and use identical overflow and underflow checks on the tangent.
- Approximation: Reviewed. Phase lookup uses exact comparisons of the same binary64 ends. No sampled interpolation replaces a piece.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader retains its own curve and n ends. For q samples, one pass over the declared chart replaces q admissions. Neither working storage nor result triples escape to another read. Changes to the input require new preparation. The single-query operation retains no index.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.evaluateHermiteGregory64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[evaluateHermiteGregory64](../../../src/internal/curve/engineCurve/evaluateHermiteGregory64.ts) fills a four-sided opening. Its input is the point, the tangent and the derivative across the side, given along each of four sides. Its result is the point and both partials of the filling at one place. This is a shape law in binary64, so Geometry owns it.

The sides are functions of one parameter, so any curve with these derivatives can bound the patch. Where the two mixed derivatives at a corner differ, the patch blends them by the distances to the two sides. No threshold is involved, and nothing names what the opening belongs to.

`src/internal/curve/engineCurve/evaluateHermiteGregory64.test.ts#reproduces a bilinear saddle and its partials inside the square` and `src/internal/curve/engineCurve/evaluateHermiteGregory64.test.ts#reproduces a surface that is cubic one way and a wave the other, in any direction and size` use two unrelated surfaces. `src/internal/curve/engineCurve/evaluateHermiteGregory64.test.ts#reproduces the saddle at a subnormal distance from a corner` checks the weights beside a corner. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. An interior sample reads the boundary jets 12 times and a corner reads them 8 times. Partials by differences would evaluate the whole patch again for each direction. No shape or mass is computed.
- Shape construction: Reviewed. The result is one point and its first partials.
- Spatial queries: Reviewed, not applicable. The parameter selects the boundary jets.
- Coupling: Reviewed. The sides couple through the four corner corrections, which have a closed form.
- Numerical decisions: Reviewed and applied. A corner correction uses the shares a/(a + b) and b/(a + b) of its two distances. Each share is at most one. The former reciprocal of the sum overflowed for a distance of 1e-310 and returned `NaN`. An exact corner takes its own branch.
- Approximation: Reviewed, not applicable. The patch law is evaluated directly, including at the removable corner.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Within one call, each sampled jet serves the blend and its correction. `src/internal/curve/engineCurve/evaluateHermiteGregory64.test.ts#reuses boundary jets at corners without duplicate edge evaluations (NM14)` limits those reads and passed on this source. The function keeps no jet after the call. A changed and restored side is read again.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.evaluateImplicitProjection64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[evaluateImplicitProjection64](../../../src/internal/curve/engineCurve/evaluateImplicitProjection64.ts) moves a point along a fixed direction to a level of a scalar field. Its input is the point with its partials, the direction, the field with its derivatives and the greatest distance to search. Its result is the point on the level with the requested partials. This is a static ray query, so Geometry owns it.

The field is a function, so a plane, a curved level and a wall between two levels use the same search. The search follows from the values, the bound of the second derivative and the rounding of the coordinates. It holds no length that belongs to one kind of field.

`src/internal/curve/engineCurve/evaluateImplicitProjection64.test.ts#solves a curved level and propagates the analytic second derivative` and `src/internal/curve/engineCurve/evaluateImplicitProjection64.test.ts#lands on the near face of a wall of any thickness and any size` check the law and the choice of the nearest crossing. `src/internal/curve/engineCurve/evaluateImplicitProjection64.test.ts#finds and proves the crossing for a seed far from the origin` checks that the place does not matter. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The field is read once at each place of the ray, and both directions share those reads. For k partials, second partials need k products with the Hessian, where one per pair needs k². They are formed only on request. No shape or mass is computed.
- Shape construction: Reviewed. One point and its partials are computed, and no level surface is meshed.
- Spatial queries: Reviewed. [firstImplicitRayRoot](../../../src/internal/curve/engineCurve/firstImplicitRayRoot.ts) decides an interval of the ray from the values at its ends and the bound of the second derivative. The field stays within K t (w - t) / 2 of its chord on an interval of width w. An interval is dropped when that enclosure leaves out the level. It is halved only when neither this nor a slope of one sign decides it. The whole range can therefore be excluded by its two ends.
- Coupling: Reviewed. The displacement along the ray is the only unknown. All partials share the gradient component along the direction.
- Numerical decisions: Reviewed and applied. Each value carries a noise of 96 machine epsilons. It covers the 64 that `IAutoMovieEvaluateImplicitProjection64` allows the field and the rounding of the search. The rounding of the place on the ray is added through the length of the gradient, with room for a true gradient four times as long. A slope that is read excludes no crossing. It only chooses the next place inside an interval that the values have decided. A level that is met within the noise and not crossed is refused with the place.
- Approximation: Reviewed and applied. With the stated `maxCurvature` the returned crossing is the nearest one, and `proven` is true. Without it the search estimates the bound from its reads, can miss a narrow pair of crossings and returns `proven: false`. A failure says which of the two applies. The caller therefore chooses between a proof and an estimate, and the result names the choice.

`src/internal/curve/engineCurve/firstImplicitRayRoot.test.ts#misses no crossing when the slopes it reads are wrong` checks that only values decide. `src/internal/curve/engineCurve/firstImplicitRayRoot.test.ts#takes either end of the search as a crossing when its value is within the rounding` checks the ends. `src/internal/curve/engineCurve/firstImplicitRayRoot.test.ts#excludes a whole range from its two ends and halves only under a looser bound` counts the reads. `src/internal/curve/engineCurve/evaluateImplicitProjection64.test.ts#tells what a failed search proves` checks the answers. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The field value and gradient at the hit serve every partial. A hit at the start ends the search in both directions. `src/internal/curve/engineCurve/evaluateImplicitProjection64.test.ts#reads the field once at each place of the ray, whether it finds a crossing or reports` limits the reads and passed on this source. Nothing outlives the call.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.generateContourLoft64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[generateContourLoft64](../../../src/internal/curve/engineCurve/generateContourLoft64.ts) sends the vertices, faces and rings of a contour loft to a sink in order. [tessellateContourLoft64](../../../src/internal/curve/engineCurve/tessellateContourLoft64.ts) is its production sink and collects them for Recovery's walls. Tubes, prisms and branching walls differ only in the document.

`src/internal/curve/engineCurve/generateContourLoft64.test.ts#delivers vertices in index order, triangles over them and every ring with its phases` checks the order. `src/internal/curve/engineCurve/generateContourLoft64.test.ts#leaves a declared unsupported group unresolved without tiles` checks a local refusal. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. S sections give S − 1 slabs, and each ring is sampled once. Slabs built alone would sample every interior ring twice. Faces are emitted once, and no mass is summed.
- Shape construction: Reviewed and applied. Neighbouring strips share the points of their middle ring. The two banks of a slit use the same points in opposite order.
- Spatial queries: Reviewed and applied. Chord pairs are pruned by closed bounds of published coordinates, so a touching pair is never discarded.
- Coupling: Reviewed and applied. Slabs couple through shared rings. All rings and slits are settled before the first strip, and strips are then independent.
- Numerical decisions: Reviewed and applied. Contacts use exact orientation signs. A face is omitted only when its corners are exactly collinear in metres. The omission is counted.
- Approximation: Reviewed. Every ring chord keeps the stated distance to its source curve. The document states no surface between two sections, so the triangles between them have no other law to miss.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Production passes an admitted document, so generation does not admit it again. A call without one prepares it once and throws the reasons of a refusal. Each ring is sampled once, and its period is the sum that its admission has formed. Boundaries, slits and walks are prepared once per loft. A walk that ends one slab and starts the next is expanded once by [planContourWalks64](../../../src/internal/curve/engineCurve/planContourWalks64.ts), and both strips read it.

All of this belongs to the call, and a restored document gives a fresh and equal loft.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.generateSupportCurve64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[generateSupportCurve64](../../../src/internal/curve/engineCurve/generateSupportCurve64.ts) takes the support harmonics of a smooth convex outline, a plane, and either a span count or a permitted distance. It returns a closed cubic curve with its perimeter, a lower bound of its radius and its error. This constructs a static shape, so Geometry owns it.

Any number of harmonics can be given, and the frame puts the outline in any plane. An outline is refused where its radius of curvature is not proven positive, because it is then not proven convex. The limits on the spans and on the distance follow from the remainder and the rounding of the controls.

`src/internal/curve/engineCurve/generateSupportCurve64.test.ts#fits a circle at quarter-turn phases with closed-form qualifications`, `src/internal/curve/engineCurve/generateSupportCurve64.test.ts#translates and bounds curvature of higher harmonics` and `src/internal/curve/engineCurve/generateSupportCurve64.test.ts#takes any number of harmonics` use unrelated outlines. `src/internal/curve/engineCurve/generateSupportCurve64.test.ts#lies in an authored plane` checks the frame. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. S stations need S sine and cosine pairs for all H harmonics, through indices modulo S. Direct summation needs S times H. No face or mass is computed.
- Shape construction: Reviewed and applied. The span count is the smallest that keeps the stated distance, found in closed form and corrected by one. [spans](../../../src/internal/curve/engineCurveMath64/spans.ts) joins the stations and their derivatives into a closed path, so neighbouring cubics meet with the same point and derivative.
- Spatial queries: Reviewed, not applicable. The table is indexed by harmonic and station.
- Coupling: Reviewed. Position and derivative come from the same sums. The curve is convex only if its radius of curvature stays positive, which is decided before any output.
- Numerical decisions: Reviewed and applied. [boundSupportRadius](../../../src/internal/curve/engineCurve/boundSupportRadius.ts) rounds its derivative sums upward and subtracts the rounding of each value, so a positive answer is certain. An undecided radius is refused.
- Approximation: Reviewed and applied. The cubic Hermite remainder is the fourth derivative bound times width⁴/384. The estimate carries a further factor of √2. A stated distance is refused when the rounding of the controls exceeds the share that this factor leaves. The last phase width takes the remainder, so the widths sum to exactly one turn.

`src/internal/curve/engineCurve/generateSupportCurve64.test.ts#refuses a distance below the rounding of the controls, which grows with the origin` and `src/internal/curve/engineCurve/generateSupportCurve64.test.ts#divides exactly one turn among any number of spans` check the refusal and the widths. `src/internal/curve/engineCurve/generateSupportCurve64.test.ts#keeps a distance a little above that rounding along the whole curve` checks the smallest accepted distance. `src/internal/curve/engineCurve/boundSupportRadius.test.ts#stays between zero and the exact minimum of two harmonics, however small it is` compares the radius bound with a closed minimum. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One table of sines and cosines serves every harmonic, position and derivative. Neighbouring spans use the same station values. The table belongs to the call. An edited harmonic therefore changes the bounds, the span count and the controls together, and the restored one gives the first curve.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.measureContourFace64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A face can have area in millimetres and lose it when its corners are rounded to metres. The loft asks [measureContourFace64](../../../src/internal/curve/engineCurve/measureContourFace64.ts) for both sizes and omits a face that vanished in the published corners. The rule reads three points and depends on no asset.

`src/internal/curve/engineCurve/measureContourFace64.test.ts#reads the cross-product length in square millimetres and square metres` and `src/internal/curve/engineCurve/measureContourFace64.test.ts#measures zero for collinear points` check the two values. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Two cross products are formed, one per unit. Scaling the first would save one product but could not see a collapse in metres. No shape is built and no mass is summed.
- Shape construction: Reviewed, not applicable. The three points are measured as given.
- Spatial queries: Reviewed, not applicable. There is one triangle.
- Coupling: Reviewed, not applicable. The two measurements are independent.
- Numerical decisions: Reviewed and applied. [triangleCrossLength64](../../../src/internal/curve/engineCurve/triangleCrossLength64.ts) scales edges outside 1e-150 to 1e150. A length within 16 machine epsilons of the squared largest edge is decided by the exact signs of [hasTriangleArea](../../../src/internal/triangle-geometry/hasTriangleArea.ts). The result is zero exactly for collinear corners.
- Approximation: Reviewed. Conversion to metres rounds each coordinate once, as the published mesh does. The metre value therefore measures the face that is published.

`src/internal/curve/engineCurve/measureContourFace64.test.ts#is zero exactly for collinear corners, whatever the rounded products say` offers a sliver whose rounded area is zero and a collinear triangle whose rounded area is not. It passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function reads its three points once per unit and keeps nothing. Preparation would cost more than the measurement, because the loft measures each candidate face once. A moved and restored corner gives the first pair of values.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.measureCubicCurveLength64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[measureCubicCurveLength64](../../../src/internal/curve/engineCurve/measureCubicCurveLength64.ts) measures a cubic path with a proven error. Kinematics' [measureWay](../../../../kinematics/src/internal/path-laying/measureWay.ts) calls it for each piece of a way that moves along several axes. It passes the piece as one span and adds `differenceMm` to the error of the way. The input is any admitted cubic curve and names no body or action.

`src/internal/curve/engineCurve/measureCubicCurveLength64.test.ts#meets the closed length of a parabola of a millimetre and of a kilometre in proportion` and `src/internal/curve/engineCurve/measureCubicCurveLength64.test.ts#integrates a straight polyline exactly` check the length. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. An accepted part needs 8 speed evaluations. The former comparison of a part with its two halves needed 24. A part whose bound fails costs none. Where the products of the coefficients already show that, not even the roots of the bound are taken. A part around a place without speed needs 8 evaluations on each side of the place, where halving towards it needed them at each step. No shape or mass is computed.
- Shape construction: Reviewed, not applicable. The controls are read, and no polyline is made.
- Spatial queries: Reviewed, not applicable. The parameter interval is divided, and nothing is searched in space.
- Coupling: Reviewed and applied. Spans and parts share one error budget. Each takes at most half of what is left, and an unused share passes on.
- Numerical decisions: Reviewed and applied. Control differences are scaled by an exact power of two, so no square overflows. A difference that overflows is refused. A part is halved until its bound fits or the rounding of the length is reached.
- Approximation: Reviewed and applied. [integrateCubicSpeed64](../../../src/internal/curve/engineCurve/integrateCubicSpeed64.ts) finds an ellipse around the part, of parameter r of at least 2, on which the squared speed stays within 0.98 of its middle value. The speed is analytic there. Eight Gauss-Legendre nodes then miss its integral by at most 8 r^-16 times the middle speed and half the width. Where no such ellipse exists, the bound is the width times the largest speed. Where that does not fit either, [integrateVanishingSpeed64](../../../src/internal/curve/engineCurve/integrateVanishingSpeed64.ts) takes out the place of least speed as a linear factor. The velocity is this factor times a vector that is linear in the parameter, plus the velocity at the place. The last term is left out, and the bound counts its size times the width. The same rule and ellipse then bound the product on each side of the place. The part is halved where this bound does not fit. `differenceMm` adds the rounding of the operations and of the stored nodes and weights.

`src/internal/curve/engineCurve/measureCubicCurveLength64.test.ts#bounds its error on a cusp, on near cusps and on an inner loop` and `src/internal/curve/engineCurve/measureCubicCurveLength64.test.ts#bounds its error on a straight span that turns back once or twice, inside and at an end` require `differenceMm` to contain the distance to a closed length. The node and weight allowance rests on `src/internal/numeric-integration/GAUSS_LEGENDRE_8.test.ts#has the published nodes and weights`. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The scaled control differences of a span are formed once and serve all its parts. The stack holds only the parts still open. Every buffer belongs to the call. A moved handle changes the speed even with fixed ends, and the restored handle gives the first length.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.measureCurveLength64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[measureCurveLength64](../../../src/internal/curve/engineCurve/measureCurveLength64.ts) takes pieces of a curve, each as a parameter interval and its derivative, with a permitted deviation. It returns the length and the difference that remained. This is a static measurement, so Geometry owns it.

Each piece gives a derivative and may give a speed enclosure on closed intervals. The representation of the curve does not matter. Curves with cubic controls belong to `measureCubicCurveLength64`, which proves its error from them. One overload keeps the findings of a derivative that can refuse. The other returns the length or throws their joined reasons. The depth of the division follows from the deviation and the rounding of the sum.

`src/internal/curve/engineCurve/measureCurveLength64.test.ts#meets the closed length of a line and a parabola within the deviation asked for, in any direction and size` checks unrelated curves. `src/internal/curve/engineCurve/measureCurveLength64.test.ts#retains a derivative warning with a successful measurement` checks the findings. Both passed with interval support.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A panel needs eight speed evaluations, and a split reuses the two half integrals already formed. Fresh integration of each half would repeat 16 evaluations per split. No shape or mass is computed.
- Shape construction: Reviewed, not applicable. The callback gives speed directly.
- Spatial queries: Reviewed, not applicable. Panels follow the stated domain.
- Coupling: Reviewed. Pieces and halves share the permitted deviation. Only the final outward error against the published length decides whether the sum meets the target.
- Numerical decisions: Reviewed. Domains are checked before any callback. A failed callback stops the piece in declared order.
- Approximation: Reviewed and applied. [measure](../../../src/internal/curve/engineCurveLengthQuadrature64/measure.ts) multiplies the supplied speed range by the outward width between actual cuts and accumulates both ends outward. It compares the published sum with both endpoints, including quadrature and addition errors. The two rules alone return a sampled difference. A missing interval or an insufficient panel limit leaves the proof undecided.

On [0, 1], let h = 1/128. Take the derivative along X to be 6s(1 − s)/h for s = t/h in [0, 1] and zero elsewhere. Its integral is 1 mm. The first interior node of the left half lies beyond h, so both endpoints and all 24 nodes give zero. This is a counterexample derived from the eight-node rule. `src/internal/curve/engineCurve/measureCurveLength64.test.ts#encloses a narrow speed pulse missed by both rules and reports limited and missing bounds` checks all three outcomes. A binary tree of n final panels uses at most 2n − 1 interval reads. `src/internal/curve/engineCurve/measureCurveLength64.test.ts#bounds the final length across pieces and distinguishes an unavailable interval` checks the sum and a missing range. Both cases failed before interval support and passed afterward. `src/internal/curve/engineCurve/measureCurveLength64.test.ts#checks the interval limit inclusively and keeps the checked derivative findings` passed at and on both sides of the target. It also checked an overflowing upper product. The additive bound depends on the supplier enclosing the original speed throughout each requested interval.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[measure](../../../src/internal/curve/engineCurveLengthQuadrature64/measure.ts) carries the half integrals into the next split, so no accepted node is read twice. The stack and the budget belong to the call. The caller's callback is read again after an edit, and no earlier value survives.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.nearestContourIntervals64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[nearestContourIntervals64](../../../src/internal/curve/engineCurve/nearestContourIntervals64.ts) takes sections of closed loops with known events and a sample count. It returns the groups of loops that continue each other across each gap, in the form that a contour loft reads. This is a static distance query between shapes, so Geometry owns it.

It serves sections whose connection is not stated. Where the connection is known, the document states it, and no distance decides. Loops are matched by winding and distance only, so any number of sections, loops and events can be given. A loop without a partner is returned with its reason. Two distances count as equal within their rounding, which follows from the size of the loops.

`src/internal/curve/engineCurve/nearestContourIntervals64.test.ts#joins the closest loops of one winding first`, `src/internal/curve/engineCurve/nearestContourIntervals64.test.ts#leaves a loop without a partner of its winding unsupported` and `src/internal/curve/engineCurve/nearestContourIntervals64.test.ts#gives an event's loops one group and matches only the others` check the choice. The earlier pass predates this change.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A loop is sampled once, and only where two or more pairs compete. A sole pair needs no sample, because its distance decides nothing. No face or mass is computed.
- Shape construction: Reviewed, not applicable. The result is a list of intervals.
- Spatial queries: Reviewed and applied. The largest axis gap between sample boxes bounds every distance to a chord. Subtracting the full rounding allowance gives the initial lower bound. A pair outside the closest free distance plus the tie allowance waits. For overlapping boxes, the partial sums of nonnegative distances give increasing bounds with the original divisors. A complete comparison of m and n samples still takes up to 2mn projections.
- Coupling: Reviewed. A loop can be used once, so earlier choices limit later ones. The result joins the closest free pair first, as documented, and is not a global optimum.
- Numerical decisions: Reviewed and applied. [prepareLoopSeparation64](../../../src/internal/curve/engineCurve/prepareLoopSeparation64.ts) scales all competing loops by one power of two, so no square leaves binary64. It returns the difference up to which rounding can change the order of two distances. For n points in the longest loop this is twice 132 + 4n half units of the largest coordinate. Pairs within that difference count as equal and keep the declared order of their loops, so truly equal pairs always do.
- Approximation: Reviewed, not applicable. `IAutoMovieNearestContourIntervals64` defines the distance by the points that the caller's sample count selects. The chords belong to that definition and replace no other law. The contract states that a shape between two points takes no part.

Consider k loops on each section with m samples each and the same winding. Suppose each corresponding pair is closer than every other pair's lower bound by more than the tie allowance. The search computes k² box bounds but at most 2km² projections, since only the k corresponding pairs reach the distance calculation. Measuring every pair needs 2k²m² projections on the same samples. Each paused comparison resumes in the same summation order, so it adds no rounding step to the final means.

`src/internal/curve/engineCurve/nearestContourIntervals64.test.ts#joins the first of two mirrored loops, whichever side rounding favours` checks equal pairs, and `src/internal/curve/engineCurve/nearestContourIntervals64.test.ts#makes the same choice at sizes whose squares leave binary64` checks the scale. `src/geometry/curve/AutoMovieGeometryCurve.test.ts#verifies Batch 11 work counts, lazy sampling, extreme scales, and edit/undo parity for remaining Curve operations` requires no span read for a sole pair and four for four competing loops, where one read per pair and side makes eight. The earlier pass predates this change.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[prepareContourEventBrackets64](../../../src/internal/curve/engineCurve/prepareContourEventBrackets64.ts) indexes the events once per request. Samples, bounds and chords serve every pair containing that loop on either side of its section. A paused comparison retains the next point and both sums. A pair that loses a loop needs no more work. Removing loops can only increase the minimum free distance, so a surviving tie stays eligible. Two heaps retain those pairs by distance and declaration order. A new request starts with fresh samples.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.planContourSlabs64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[generateContourLoft64](../../../src/internal/curve/engineCurve/generateContourLoft64.ts) needs the loops that each gap between sections joins. [planContourSlabs64](../../../src/internal/curve/engineCurve/planContourSlabs64.ts) gives them for continuing, branching and ending loops. Undamaged groups of a damaged gap still reach the loft. The groups come from the document alone.

`src/internal/curve/engineCurve/planContourSlabs64.test.ts#takes the groups of the declared interval and diagnoses the loop that none names` and `src/internal/curve/engineCurve/planContourSlabs64.test.ts#plans one slab per adjacent slice pair` check the plan. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. S sections give S − 1 slabs. E events are indexed once by gap, and each slab reads its own. A scan per slab reads (S − 1)E events. No face or mass is computed.
- Shape construction: Reviewed, not applicable. The plan holds names and reads no curve.
- Spatial queries: Reviewed, not applicable. Slabs follow the order of sections.
- Coupling: Reviewed. A repeated loop affects only the groups that name it.
- Numerical decisions: Reviewed. Names, ordinals and windings are compared exactly.
- Approximation: Reviewed, not applicable. Declared groups are kept as stated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call builds one event index and one interval map. The loft requests one plan and passes its groups to boundaries, walks and strips. No later stage groups the loops again. The plan holds no state outside the call, so a moved and restored event gives the first grouping.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.planContourWalks64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A strip joins one closed walk to another. A side with several rings must first become one walk through slits. [generateContourLoft64](../../../src/internal/curve/engineCurve/generateContourLoft64.ts) uses the preparation and resolution returned by [planContourWalks64](../../../src/internal/curve/engineCurve/planContourWalks64.ts) for sides of any number of rings.

`src/internal/curve/engineCurve/planContourWalks64.test.ts#resolves one ring as its own points` and `src/internal/curve/engineCurve/planContourWalks64.test.ts#expands a prepared walk through a point later cut into a shared ring` check a single ring and a shared one. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Creation joins nothing. The first preparation of k rings makes k − 1 joins, and a repeated one makes none. Joining at every read makes k − 1 joins each time. Each join after the first is preceded by one expansion of the walk so far, which reads its points and the rings it passes. A prepared walk of w points is expanded at its first read. Two slabs that share it read w points once instead of twice. No face or mass is computed.
- Shape construction: Reviewed. A single ring is returned as it is. A slit adds the same points to both of its banks.
- Spatial queries: Reviewed. The choice of a slit belongs to the slit helper. The planner itself looks up ordered ring names.
- Coupling: Reviewed and applied. A slit can add a point to a ring that an older walk uses. All preparations therefore come before the first resolution, and a late one is refused. A slit can also add several points to its ring, and the next slit of the same walk must choose among the present edges. The walk is therefore expanded before that slit, with point indices that serve only that expansion. `src/internal/curve/engineCurve/planContourWalks64.test.ts#cuts a further slit into an edge that the last one divided` checks both halves of a divided edge and passed on this source.
- Numerical decisions: Reviewed. Names and point identities are compared exactly.
- Approximation: Reviewed, not applicable. The planner adds no curve approximation of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`src/internal/curve/engineCurve/planContourWalks64.test.ts#cuts a slit once for one selection of rings` checks that a prepared selection is not joined again. `src/internal/curve/engineCurve/planContourWalks64.test.ts#refuses an unprepared walk and preparation after resolution` checks the order. Both passed on this source.

The first request for a singleton or a prepared walk closes preparation, so rings and identities no longer change. An unknown walk throws and leaves preparation open. The planner therefore keeps the expanded walk and returns it again. [tessellateContourStrip64](../../../src/internal/curve/engineCurve/tessellateContourStrip64.ts), its production reader, copies the points that it reorders and leaves the walk unchanged. A failed expansion is not kept. `src/internal/curve/engineCurve/planContourWalks64.test.ts#expands a walk once for all its readers and refuses again after a failure` checks both and passed on this source. The planner belongs to one loft, and an edited ring needs a new planner.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.planLocalHermite64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[planLocalHermite64](../../../src/internal/curve/engineCurve/planLocalHermite64.ts) takes cubic paths at stations, a tolerance and a cell budget. It returns the field between the paths and, for each interval, the cells that keep the tolerance. [tessellateLocalHermite64](../../../src/internal/curve/engineCurve/tessellateLocalHermite64.ts) emits its faces from these cells. The plan is static shape construction, so Geometry owns it.

The paths can have any number of spans and stations and lie anywhere in space. A cell is divided by its second derivatives and the tolerance alone. An interval that exceeds the budget returns its reason and leaves the others.

`src/internal/curve/engineCurve/planLocalHermite64.test.ts#keeps an affine cell whole with zero curvature error` and `src/internal/curve/engineCurve/planLocalHermite64.test.ts#keeps every triangle within the tolerance of the curved sheet, in any direction and size` use a flat sheet and an unrelated curved one. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Each visited cell needs one bound. A cell that qualifies whole avoids two children, and a split beyond the budget computes neither child. No face or mass is computed.
- Shape construction: Reviewed and applied. Path spans of one interval become bicubic cells, and each accepted leaf keeps its net for emission.
- Spatial queries: Reviewed, not applicable. Cells are refined by an error bound.
- Coupling: Reviewed. Neighbouring stations couple in the field that is already prepared. Each interval has its own budget.
- Numerical decisions: Reviewed. A leaf qualifies when its rounded-up bound is at most the tolerance. A chart interval without a middle, an overflow and an exhausted budget are three separate reasons.
- Approximation: Reviewed and applied. The bound Muu/8 + Muv/4 + Mvv/8 holds for every triangle with corners on the cell. It is rounded upward and includes the rounding of the halvings and published corners, taken from the largest coordinate of the interval.

`src/internal/curve/boundBicubicSecondDerivatives64.test.ts#bounds the exact terms from above, within their rounding, at every size and offset` compares the bound with exact terms. It passed at all five scales, including subnormal controls.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The planner prepares one field and restricts each interval once. A child cell halves its parent's net. The stream asks for the plan of an interval once. The planner belongs to that stream, so an edited station needs a new one, and its undo gives the first plans again.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.prepareBicubicAtlasBoundary64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[bicubicAtlasPlan64](../../../src/internal/curve/engineCurve/bicubicAtlasPlan64.ts) needs to know which patch sides are one curve. [prepareBicubicAtlasBoundary64](../../../src/internal/curve/engineCurve/prepareBicubicAtlasBoundary64.ts) answers from four control identities or from a stated curve and interval. The same rule serves whole sides, reversed sides and partial sides in the atlases of Recovery and Render.

`src/internal/curve/engineCurve/prepareBicubicAtlasBoundary64.test.ts#binds a patch side to its canonical cubic once` and `src/internal/curve/engineCurve/prepareBicubicAtlasBoundary64.test.ts#keeps a side's own curve apart from a stated curve of the same name` check the identities. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. P patches present 4P sides, and each stated side is restricted once. Sides with the same authority share one record. No face or mass is computed.
- Shape construction: Reviewed and applied. A reversed side reads the same curve backwards and does not store a second one.
- Spatial queries: Reviewed, not applicable. Equal positions with different identities stay apart.
- Coupling: Reviewed. Only sides of one authority must agree. Patch interiors stay independent.
- Numerical decisions: Reviewed and applied. Controls that share an identity are compared exactly, and a difference is reported as a conflict.
- Approximation: Reviewed. A partial side is the exact restriction of its cubic up to the rounding of the halvings or blends, which the planner adds to its bound.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The planner passes a map that receives each restricted side, so the side is not restricted twice. `src/internal/curve/engineCurve/prepareBicubicAtlasBoundary64.test.ts#reads each boundary authority control ID once instead of cloning and mapping twice (NM9)` limits the identity reads. `src/internal/curve/engineCurve/prepareBicubicAtlasBoundary64.test.ts#hands out the restricted controls of each stated side in its own direction` checks what the map receives. `src/internal/curve/engineCurve/bicubicAtlasPlan64.test.ts#restricts each side of a patch once, whether its curve is stated or its own` checks the four sides with zero, one and four declared intervals. Repeating the restriction reads each endpoint twice more than the eight reads for preparation and planning. All three passed on this source. The map lives for one plan, and an edited interval gets a new one.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.prepareContourBoundaries64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Two slabs that meet at a section must use the same points of its rings. [generateContourLoft64](../../../src/internal/curve/engineCurve/generateContourLoft64.ts) asks [prepareContourBoundaries64](../../../src/internal/curve/engineCurve/prepareContourBoundaries64.ts) to refine them until neither slab needs a further point. A refusal stays with its own group.

`src/internal/curve/engineCurve/prepareContourBoundaries64.test.ts#refines again after a slit inserts knots` and `src/internal/curve/engineCurve/prepareContourBoundaries64.test.ts#keeps an interaction arithmetic failure local to its group` check both promises. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A later pass visits only groups with a changed ring. Two slabs that select the same rings of one section share one contact search. A full repeat searches every group in every pass. No face or mass is computed.
- Shape construction: Reviewed and applied. Points are added to the shared ring, so both slabs see them. Source phases stay with the points.
- Spatial queries: Reviewed. Contacts come from [refineContourInteractions64](../../../src/internal/curve/engineCurve/refineContourInteractions64.ts), whose bounds discard no touching pair.
- Coupling: Reviewed and applied. Groups couple through shared rings only. The passes end when no ring gains a point.
- Numerical decisions: Reviewed. Point counts decide whether a ring changed. A contact that cannot be separated is recorded and does not stop unrelated groups.
- Approximation: Reviewed. An added point lies on the source curve, and both new chords are checked against the tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A contact result is kept only if it added no point. It stays valid while its rings have the same point counts, because refinement and slits only add points. `src/internal/curve/engineCurve/prepareContourBoundaries64.test.ts#skips untouched slabs on follow-up refinement passes (NM10)` checks the skipped groups. `src/internal/curve/engineCurve/prepareContourBoundaries64.test.ts#searches the rings of a section once for both slabs that select them, and again after a change` limits the coordinate reads for one and for two shared sections. Both passed on this source. All kept results end with the call.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.prepareContourDocument64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareContourDocument64](../../../src/internal/curve/engineCurve/prepareContourDocument64.ts) admits the sections, events and intervals of any contour document. [realizeContourLoft64](../../../src/internal/curve/engineCurve/realizeContourLoft64.ts) calls it once for every loft of Recovery's `reconstructRecoveryWalls`, and the public operation calls the same function. Refused interval addresses come with the document, so the loft still builds its other parts. A defect of the whole document returns its error and no value.

`src/internal/curve/engineCurve/prepareContourDocument64.test.ts#drops an empty section at an admitted event and maps the event` and `src/internal/curve/engineCurve/prepareContourDocument64.test.ts#keeps the document when only an interval address is refused` check the document. `src/internal/curve/engineCurve/prepareContourDocument64.test.ts#refuses a nonpositive chord tolerance, unordered sections or an unsaved event bracket` checks the refusals without a value. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. S sections and E events are read S + E times through one set of event coordinates. A scan of the events per section reads S times E. No face or mass is computed.
- Shape construction: Reviewed, not applicable. The document keeps references to its curves and evaluates none.
- Spatial queries: Reviewed, not applicable. Section order gives the neighbours.
- Coupling: Reviewed. The order of sections concerns the whole document. An event concerns only its gap.
- Numerical decisions: Reviewed. Section coordinates must increase by exact comparison, and an event coordinate must match exactly.
- Approximation: Reviewed, not applicable. No curve is sampled.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The sections are indexed once, and event admission reads that index. The admitted document serves every later stage of a loft that receives it. The function keeps nothing itself. A changed and restored event is admitted from the current declarations.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.realizeContourLoft64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Recovery's `reconstructRecoveryWalls` needs a mesh, its construction curves and every reason why a part is missing. [realizeContourLoft64](../../../src/internal/curve/engineCurve/realizeContourLoft64.ts) returns them for any contour document. A refused group leaves the rest of the mesh in place.

`src/geometry/curve/AutoMovieGeometryCurve.test.ts#guards extreme-scale contour normals/strips, O(1) cell splits, Bernstein roots, subquadratic interaction refinement, shared atlas edges, and edit/undo parity` checks the realized result. It passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The document is admitted once for construction and tessellation, where separate stages would admit it twice. A globally invalid document builds no mesh. No mass is summed.
- Shape construction: Reviewed. Construction curves are the rings that the loft has already sampled. The faces are those of the loft, unchanged.
- Spatial queries: Reviewed. Realization adds no query to the contact search of the loft.
- Coupling: Reviewed. Admission findings and group findings are independent and are joined in order.
- Numerical decisions: Reviewed. Realization decides nothing by itself beyond the presence of a mesh and of findings. An incomplete loft always carries its reasons.
- Approximation: Reviewed. Every section chord keeps the stated distance to its curve. Nothing states a surface between sections.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The admitted document passes to [tessellateContourLoft64](../../../src/internal/curve/engineCurve/tessellateContourLoft64.ts), which does not admit it again. No state remains after the call, so an edited and restored interval gives a fresh and equal result.

The loft below it samples each ring once. [sampleContourRing64](../../../src/internal/curve/engineCurve/sampleContourRing64.ts) takes its period from the sum formed at admission.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.refineContourInteractions64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Chords of two rings can cross although their source curves do not. [prepareContourBoundaries64](../../../src/internal/curve/engineCurve/prepareContourBoundaries64.ts) asks [refineContourInteractions64](../../../src/internal/curve/engineCurve/refineContourInteractions64.ts) to split such chords until they separate or cannot be split. The rule reads published points and source leaves of any rings.

`src/internal/curve/engineCurve/refineContourInteractions64.test.ts#splits a bulging source leaf until its chords clear the other ring` and `src/internal/curve/engineCurve/refineContourInteractions64.test.ts#retains crossing straight chords without a source leaf as unresolved` check both ends. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Fewer than two rings cause no search. Each contact bounds the distance of its leaves once. No face or mass is computed.
- Shape construction: Reviewed and applied. Only the two leaves of a contact are candidates for a split. The new point lies on the source curve.
- Spatial queries: Reviewed and applied. Extents along one axis are sorted, and a pair whose closed intervals are disjoint needs no intersection test. A scan of rings with m and n chords tests mn pairs. The extents are minima and maxima of published coordinates, so they are exact.
- Coupling: Reviewed. A split changes only its ring, so pairs of unchanged chords stay decided.
- Numerical decisions: Reviewed and applied. Intersections use exact orientation signs, including touching and collinear chords. The leaf farther from its chord is split first. [encloseChordDistance64](../../../src/internal/curve/engineCurve/encloseChordDistance64.ts) encloses each distance through the shared [encloseSegmentDistance64](../../../src/internal/loft/engineContourLoftCurves64/encloseSegmentDistance64.ts). When the lower bound is nonpositive, a control off the finite chord needs an exact distance to decide whether the leaf can split. For two positive enclosures, exact distances decide the order only when the bounds leave it open.
- Approximation: Reviewed. Both chords of a split leaf are checked against its tolerance.

`src/internal/curve/engineCurve/prepareChordContacts64.test.ts#asks nothing of rings that lie apart, and every overlap of rings that do not` checks the pruning. `src/internal/curve/engineCurve/encloseChordDistance64.test.ts#encloses the exact distance of the farther control at every size and offset` checks the enclosure. `src/internal/curve/engineCurve/refineContourInteractions64.test.ts#splits first the leaf whose control lies farther from its chord, down to the last bit` checks the order of two leaves with nearly the same distance. `src/internal/curve/engineCurve/refineContourInteractions64.test.ts#measures exactly only where the bounds of two leaves overlap, and searches no ring` checks one read per inner control for each enclosure, one more for the split leaf and four extra reads for the exact comparison on a tie. All four passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[prepareChordContacts64](../../../src/internal/curve/engineCurve/prepareChordContacts64.ts) keeps which chords it has already found apart. After a split it compares only the new chords, and it sorts the second ring again only if that ring changed. The bounds, net and middle phase of a split are prepared once per contact. The split itself goes through [splitContourLeaf64](../../../src/internal/curve/engineCurve/splitContourLeaf64.ts), which the slit uses too, so no second copy of that rule remains. Nothing survives the call.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.rootsCubicBernstein64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Physics needs the times at which a cubic reaches zero. `aimBounce` asks for a bounce time and `preparePatch` for the share of a patch. [rootsCubicBernstein64](../../../src/internal/curve/engineCurve/rootsCubicBernstein64.ts) returns the separate roots on the unit interval in order. The coefficients carry no unit and no meaning.

`src/internal/curve/engineCurve/rootsCubicBernstein64.test.ts#finds the same roots at any size of the coefficients and tells close ones apart` and `src/internal/curve/engineCurve/rootsCubicBernstein64.test.ts#reports end roots and nothing for a zero or rootless cubic` check the list. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The cubic is evaluated once at each of at most four cuts, and both neighbouring intervals use the value. Separate end values need up to six. No shape or mass is computed.
- Shape construction: Reviewed, not applicable. Only parameters are returned.
- Spatial queries: Reviewed, not applicable. The two roots of the derivative divide the interval into monotone parts.
- Coupling: Reviewed and applied. Each part with a change of sign has one root and is solved alone. A bracket secures the Newton steps.
- Numerical decisions: Reviewed and applied. A value within 15 roundings of the largest coefficient counts as zero, which covers its evaluation. Neighbouring cuts within that bound are one root, because the cubic is monotone between them. A rounded critical point changes the value by far less, since the derivative vanishes there.
- Approximation: Reviewed, not applicable. The cubic itself is solved. Two roots closer than the evaluation can separate are returned as one.

`src/internal/curve/engineCurve/rootsCubicBernstein64.test.ts#decides a value just below and just above fifteen roundings of the largest coefficient, at any size and sign` offers end values and critical values on both sides of the threshold. It also offers three roots that merge below the threshold and stay apart above it. It passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The values at the cuts serve both sides of each cut. The derivative row is formed only for a part that is solved. Physics passes new coefficients for each request, so no preparation would be read again. The function has no state, and restored coefficients give the first list.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.sampleContourRing64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[generateContourLoft64](../../../src/internal/curve/engineCurve/generateContourLoft64.ts) needs each ring as points with their source phases. [sampleContourRing64](../../../src/internal/curve/engineCurve/sampleContourRing64.ts) returns them, or a reason that names only this ring. Any closed cubic curve can be passed.

`src/internal/curve/engineCurve/sampleContourRing64.test.ts#keeps every chord of a circle within the tolerance, in any direction and size` and `src/internal/curve/engineCurve/sampleContourRing64.test.ts#keeps the first endpoint of a curve it cannot sample` check both results. `src/internal/curve/engineCurve/sampleContourRing64.test.ts#marks a collapsed ring as unsupported` checks the exact reason of a collapsed ring, which differs from that of a failed one. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One tessellation gives the points and tells whether they span a plane. A second area test here would read all points again. No face or mass is computed.
- Shape construction: Reviewed and applied. A straight span keeps one leaf. A bent span is halved only where its chord is too far away.
- Spatial queries: Reviewed, not applicable. One curve is read in order.
- Coupling: Reviewed, not applicable. Rings are sampled independently.
- Numerical decisions: Reviewed. [tessellateContour64](../../../src/internal/loft/engineContourLoftCurves64/tessellateContour64.ts) decides collapse by exact signs. A ring without area keeps its points and is reported.
- Approximation: Reviewed and applied. The distance of a cubic to its chord is at most three quarters of the larger distance of its inner controls to that chord. The bound is rounded upward before it is compared with the tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each point keeps its leaf and net, so later refinement starts from them without a rebuild. The loft samples a ring once for all slabs. No state remains after the call.

The period is the sum of the n phase widths that [assertCurve64](../../../src/internal/curve/engineCurve/assertCurve64.ts) forms at admission and `tessellateContour64` passes on. The widths are not added again for it. The last leaf could not supply it, because leaves that do not move are dropped.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.splitContourLeaf64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A ring sometimes needs one more point on a curved chord. [splitContourLeaf64](../../../src/internal/curve/engineCurve/splitContourLeaf64.ts) cuts a leaf at a given phase and returns the leaves of both sides. [refineContourInteractions64](../../../src/internal/curve/engineCurve/refineContourInteractions64.ts) cuts at the middle phase to separate two rings. [generateContourLoft64](../../../src/internal/curve/engineCurve/generateContourLoft64.ts) cuts where a slit meets the ring.

`src/internal/curve/engineCurve/splitContourLeaf64.test.ts#cuts at the interior phase and starts each side one level deeper` and `src/internal/curve/engineCurve/splitContourLeaf64.test.ts#refuses a phase on or outside the leaf` check the cut. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One split reads one leaf. Sampling the ring again would read all of its spans. No face or mass is computed.
- Shape construction: Reviewed and applied. The cut follows de Casteljau's rule, so both sides are the same cubic and meet in the same point.
- Spatial queries: Reviewed, not applicable. The caller names the leaf and the phase.
- Coupling: Reviewed. The two sides share only the new point.
- Numerical decisions: Reviewed. The phase must lie strictly inside the leaf by exact comparison. A side that cannot reach the tolerance at depth 30 or within its leaf budget throws.
- Approximation: Reviewed and applied. A child can lie farther from its own chord than the parent's bound suggests. Both sides are therefore checked against the tolerance and divided further when they fail.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The split uses the net kept in the leaf. Its results carry their own nets, so a later split rebuilds nothing. Other leaves of the ring are not read. The input leaf is unchanged, and the same phase gives the same pieces again.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.tessellateBicubicAtlas64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Recovery and Render need a mesh from bicubic patches that share sides. [realizeBicubicAtlas64](../../../src/internal/bicubic-atlas/realizeBicubicAtlas64.ts) serves both and reads this stream, [tessellateBicubicAtlas64](../../../src/internal/curve/engineCurve/tessellateBicubicAtlas64.ts), in chunks of a size that the caller limits. Patches, tolerance and budget come from the request.

`src/internal/curve/engineCurve/tessellateBicubicAtlas64.test.ts#streams two triangles per affine patch` and `src/internal/curve/engineCurve/tessellateBicubicAtlas64.test.ts#refuses an out-of-range boundary owner before the first chunk` check the stream and its refusals. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Coefficient grids and triangle parameters are copied only on request. No mass is summed.
- Shape construction: Reviewed and applied. A flat patch gives two faces. [emit](../../../src/internal/curve/engineCurveBicubicAtlasEmit64/emit.ts) prepares one [jet reader](../../../src/internal/curve/engineCurve/prepareBicubicJet64.ts) per patch. A row of vertices at one `v` reduces the 16 controls to a cubic of points and one of rates, which takes 8 curve readings. Each vertex then takes 3. V vertices in R rows need 8R + 3V readings, where reducing the grid at every vertex takes 11V.
- Spatial queries: Reviewed, not applicable. Declared identities decide which sides meet.
- Coupling: Reviewed and applied. Patches share the cell budget and the phases of common sides. Everything else is local, so a failed patch leaves the others.
- Numerical decisions: Reviewed and applied. [subnormalPatchNormal64](../../../src/internal/curve/engineCurve/subnormalPatchNormal64.ts) rescales a cross product with a positive subnormal length before measuring it again, so its reciprocal cannot overflow. The public case `src/geometry/curve/AutoMovieGeometryCurve.test.ts#normalizes a subnormal cross product on a bicubic patch` failed before the change and passed afterward with all four normals pointing along positive Z. [hasTriangleArea](../../../src/internal/triangle-geometry/hasTriangleArea.ts) omits a face only when its published corners are exactly collinear. The omission is reported.
- Approximation: Reviewed and applied. Each cell carries a bound of its distance to the patch, rounded upward with the rounding of the halvings and published corners. A cell above the tolerance is reported.

`src/internal/curve/engineCurve/prepareBicubicJet64.test.ts#reads the point and both partials of a known surface at corners, edges and inside, in each chart width` checks the reader against a closed form. `src/internal/curve/engineCurve/prepareBicubicJet64.test.ts#reduces the grid once for all samples at one v` counts its control reads against a reader per sample. `src/internal/curve/engineCurve/tessellateBicubicAtlas64.test.ts#keeps every published face within its stated bound when the tolerance equals that bound` compares published faces with the patch at the accepted limit. `src/internal/curve/engineCurve/tessellateBicubicAtlas64.test.ts#omits exactly the faces whose published corners are collinear` checks the omission. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One stream makes one plan and one registry, and all chunks read them. The rows of a patch serve all of its vertices, also across chunks, and are dropped with the patch. Points and normal fans are released after their last patch. `src/internal/curve/engineCurveBicubicAtlasEmit64/emit.test.ts#reads each patch grid once per patch instead of re-differentiating gridTangent per vertex (NM14)` limits the reads of a grid to eight row reads and checks unit normals on the curved patch. It passed on this source. A new stream starts without any of these, so an edited atlas cannot reuse an old part.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.tessellateContourLoft64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[realizeContourLoft64](../../../src/internal/curve/engineCurve/realizeContourLoft64.ts) needs the whole loft in memory. [tessellateContourLoft64](../../../src/internal/curve/engineCurve/tessellateContourLoft64.ts) collects the stream of [generateContourLoft64](../../../src/internal/curve/engineCurve/generateContourLoft64.ts) and adds normals. It has no loft rules of its own.

`src/internal/curve/engineCurve/tessellateContourLoft64.test.ts#tessellates a prism's lateral surface in metres with its exact area` and `src/internal/curve/engineCurve/tessellateContourLoft64.test.ts#splits one boundary into two in planes of any direction` use two unrelated shapes. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Each face is stored once, and normals are computed once for the mesh. A normal pass per slab would read the middle rings twice and miss faces across them. No mass is summed.
- Shape construction: Reviewed and applied. Slabs share the vertices of their common ring, so a ring of n points is stored once and not twice.
- Spatial queries: Reviewed. The collector searches nothing. The contact search belongs to the generation.
- Coupling: Reviewed and applied. A normal depends on faces of both neighbouring slabs, so normals follow the last face.
- Numerical decisions: Reviewed. The collector keeps every face that it receives. Near-cancelling normals are decided exactly in [computeContourNormals64](../../../src/internal/curve/engineCurve/computeContourNormals64.ts).
- Approximation: Reviewed. Section chords keep the stated distance to their curves. No law is stated between sections.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A document that the caller has admitted is used as it is. The output arrays belong to the call, and a restored document gives an equal mesh.

The generation below it samples each ring and expands each walk once. [sampleContourRing64](../../../src/internal/curve/engineCurve/sampleContourRing64.ts) takes its period from the sum formed at admission.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.tessellateContourPath64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[tessellateContourPath64](../../../src/internal/curve/engineCurve/tessellateContourPath64.ts) takes saved rings and the order in which a strip steps along two of them. It returns the mesh of the strips in metres with the area and the omitted faces of each. This constructs a static shape, so Geometry owns it.

It repeats an order that is already known, where `tessellateContourStrip64` searches for one. The rings can have any number of points and lie at any two heights, and the strip can start at any point of each. A ring must have positive area and no edge without length. A face is omitted only when its published corners are collinear or its area overflows.

`src/internal/curve/engineCurve/tessellateContourPath64.test.ts#triangulates closed contour paths in authored order and refuses malformed panels` joins two equal triangles at several sizes and checks the refusals. One of its panels has an area in millimetres and none in metres. `src/internal/curve/engineCurve/tessellateContourPath64.test.ts#joins rings of different counts in each order of steps, from any pair of first points` joins a ring of four points to an unrelated one of three. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. L steps give L candidate faces and no table. A search over the same walks of m and n points fills about 2mn step areas. No mass is summed.
- Shape construction: Reviewed. Each step advances one walk and proposes one face. An omitted face does not change the next step.
- Spatial queries: Reviewed, not applicable. The steps fix every partner.
- Coupling: Reviewed. A step depends only on the current pair of points.
- Numerical decisions: Reviewed and applied. [triangleCrossLength64](../../../src/internal/curve/engineCurve/triangleCrossLength64.ts) measures each face on its published corners in metres. A face is omitted only when they are exactly collinear or when its size overflows. The former measurement in millimetres could keep a face that had vanished in metres.
- Approximation: Reviewed, not applicable. The given points are used as they are.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Vertices are written once and shared by their faces. Normals come from one call of [computeContourNormals64](../../../src/internal/curve/engineCurve/computeContourNormals64.ts), so the strip has no second rule for them. Nothing is kept between calls, and a replaced and restored step gives the first strip.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.tessellateContourStrip64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[generateContourLoft64](../../../src/internal/curve/engineCurve/generateContourLoft64.ts) must join two closed walks by triangles without using an edge three times. [tessellateContourStrip64](../../../src/internal/curve/engineCurve/tessellateContourStrip64.ts) finds the joining of least area that allows this. It reads only the points and their identities.

`src/internal/curve/engineCurve/tessellateContourStrip64.test.ts#joins opposing contours with constrained, nondegenerate strip triangles` checks the joining. `src/geometry/curve/AutoMovieGeometryCurve.test.ts#a limited contour search retains the minimum-area candidate with its unresolved conflict` checks a search that ends early. Both passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Walks of n and m points need 2nm step areas. The seam row and column are copied, where measuring them again made 2nm + n + m. No mass is summed.
- Shape construction: Reviewed and applied. The strip has n + m faces on the given points and adds none.
- Spatial queries: Reviewed. The partner of the first point is the nearest of m points, found by one scan. Ties keep the first.
- Coupling: Reviewed and applied. A dynamic program couples the two walks. [prepareContourWalk64](../../../src/internal/curve/engineCurve/prepareContourWalk64.ts) updates only the cells that a forbidden step changes, where a new table recomputes all of them. Each conflict forbids one of its steps in turn, so the first strip without a conflict has the least score.
- Numerical decisions: Reviewed and applied. Step areas are zero exactly for collinear corners. Edge and vertex use is decided by identity. Equal scores keep the order of creation.
- Approximation: Reviewed. The score is the rounded sum of areas, so strips whose areas differ by less than the rounding count as equal. The search stops after 4(n + 1)(m + 1) solves by default and then reports the strip as unqualified.

`src/internal/curve/engineCurve/prepareContourWalk64.test.ts#settles only the cells that a further step changes` checks the saved cells. `src/internal/curve/engineCurve/tessellateContourStrip64.test.ts#measures the triangle of each step once, across the seam and over all candidates of the search` limits the reads of one walk to two for each pair of points and four for each point. It also requires a second solve to read no more. Both passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The table of areas is built once and serves every candidate of the search. `src/internal/curve/engineCurve/tessellateContourStrip64.test.ts#caches point identities once per vertex instead of re-querying per tile and edge (NM2)` limits the identity reads and passed on this source. Table and queue belong to the call, so a moved and restored point starts a fresh search.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.tessellateLocalHermite64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[tessellateLocalHermite64](../../../src/internal/curve/engineCurve/tessellateLocalHermite64.ts) takes cubic paths at stations with a tolerance and budgets. It returns the surface through them as chunks of positions, normals, identities and faces, one interval at a time. This constructs a static shape, so Geometry owns it.

The paths can have any number of spans and lie anywhere in space, and the surface between them can be ruled or quadratic. Division follows from the bound of each cell, and the omission of a face from its exact corners. An interval that fails leaves a reported gap, and the others are still emitted.

`src/internal/curve/engineCurve/tessellateLocalHermite64.test.ts#keeps every published face within its stated bound when the tolerance equals that bound` meshes a curved and twisted sheet in turned frames. `src/internal/curve/engineCurve/tessellateLocalHermite64.test.ts#omits exactly the faces whose published corners are collinear` meshes unrelated flat ones. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. An interval yields its positions, normals, faces and lines once. [prepareBicubicJet64](../../../src/internal/curve/engineCurve/prepareBicubicJet64.ts) reduces the 16 controls of a cell once per row of inner vertices. V vertices in R rows need 8R + 3V curve readings, where reducing the grid at every vertex takes 11V. No mass is summed.
- Shape construction: Reviewed and applied. Neighbouring intervals share the vertices of their station. A station of n points is therefore emitted once and not twice.
- Spatial queries: Reviewed. A search in sorted chart intervals finds the cell of a parameter. No distance is compared.
- Coupling: Reviewed. Intervals couple only through their common station. A failed one leaves a reported gap.
- Numerical decisions: Reviewed and applied. [subnormalPatchNormal64](../../../src/internal/curve/engineCurve/subnormalPatchNormal64.ts) rescales a cross product with a positive subnormal length before measuring it again, so its reciprocal cannot overflow. The public case `src/geometry/curve/AutoMovieGeometryCurve.test.ts#normalizes a subnormal cross product on a ruled Hermite patch` failed before the change and passed afterward with all four normals pointing along positive Z. [hasTriangleArea](../../../src/internal/triangle-geometry/hasTriangleArea.ts) omits a face only when its published corners are exactly collinear. A normal whose length overflows is published as zero and counted.
- Approximation: Reviewed and applied. Each leaf carries the bound Muu/8 + Muv/4 + Mvv/8, rounded upward with the rounding of the halvings and published corners.

`src/internal/curve/engineCurve/tessellateLocalHermite64.test.ts#omits exactly the faces whose published corners are collinear` and `src/internal/curve/engineCurve/tessellateLocalHermite64.test.ts#leaves a normal unresolved when its length overflows, and keeps the faces` check both decisions. They passed on this source. The bound of the leaves is compared with exact terms by the case named under `planLocalHermite64`. `src/internal/curve/engineCurve/tessellateLocalHermite64.test.ts#keeps every published face within its stated bound when the tolerance equals that bound` compares published faces with the surface at the accepted limit, and passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One stream prepares one field and plans each interval once. It holds the current interval with the rows of its cells, the next plan and the shared station. `src/internal/curve/engineCurve/tessellateLocalHermite64.test.ts#hoists station widths and flattens cell grids instead of re-differentiating per vertex (NM14)` limits the reads and passed on this source. A new stream reads all stations again, so an edit and its undo leave nothing behind.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.tessellateParametricAtlas64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[tessellateParametricAtlas64](../../../src/internal/curve/engineCurve/tessellateParametricAtlas64.ts) takes patches as functions that return a point and its partials, with four named sides, step counts or a deviation, and a vertex budget. It returns one mesh in which patches share the points of common sides and keep their own normals. This constructs a static shape, so Geometry owns it.

A patch is any function of two parameters, so surfaces without a control net can be meshed. Sides meet by their declared name and exact phase, also when they run in opposite directions or at different rates. A patch that fails is omitted with its reason and returns its share of the budget.

`src/internal/curve/engineCurve/tessellateParametricAtlas64.test.ts#plans canonical charts and keeps independent valid work after failed requests, callbacks and samples` meshes level, sloped and curved patches, joins reversed and unevenly parameterized sides, and checks the patches that survive a failure. It passed with interval support.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A fixed grid of two by two cells reads nine chart points, where one read per triangle corner makes 24. For each axis a fixed count needs that many intervals and an adaptive count needs at least one. The product of the two point counts bounds the render vertices from below even on shared sides. If it exceeds the entire budget, no chart or boundary callback runs for that patch. No mass is summed.
- Shape construction: Reviewed and applied. An ordinary cell gives two faces. A cell with an extra side point gives a fan.
- Spatial queries: Reviewed, not applicable. Declared side parameters decide which points are shared.
- Coupling: Reviewed. Patches share stated sides and the vertex budget. Before the fix a chart needing six vertices contributed a midpoint to its neighbour under a budget of four. Both were omitted. The budget check now precedes phase registration. The final check still charges the extra side points and fan centres after joining.
- Numerical decisions: Reviewed and applied. [subnormalPatchNormal64](../../../src/internal/curve/engineCurve/subnormalPatchNormal64.ts) rescales a cross product with a positive subnormal length before measuring it again, so its reciprocal cannot overflow. The public case `src/geometry/curve/AutoMovieGeometryCurve.test.ts#normalizes a subnormal cross product on a parametric patch` failed before the change and passed afterward with all four normals pointing along positive Z. Admission requires positive safe integer counts on both axes when stated. [hasTriangleArea](../../../src/internal/triangle-geometry/hasTriangleArea.ts) omits a face only when its published corners are exactly collinear.
- Approximation: Reviewed and applied. [boundAtlasSteps64](../../../src/internal/curve/engineCurve/boundAtlasSteps64.ts) uses the supplied bounds on second partials over the unit square. The two variances are at most a quarter of the squared cell widths. Taylor expansion about any barycentric point bounds the error by Muu du²/8 + Muv du dv/4 + Mvv dv²/8. [boundAtlasVertex64](../../../src/internal/curve/engineCurve/boundAtlasVertex64.ts) adds the largest displacement of a published vertex from its sample to the supplied point error. This covers the whole triangle by convexity. A missing face prevents full coverage. Without bounds [settleAtlasSteps64](../../../src/internal/curve/engineCurve/settleAtlasSteps64.ts) uses only samples for adaptive counts. Fixed counts without bounds carry no continuous guarantee.

For example, the chart (u, v, 16u(1 − u)v(1 − v)) in millimetres has straight edges and zero corner twist. A single cell passes all the chord checks, yet its flat triangles miss the centre by 1 mm. `src/internal/curve/engineCurve/tessellateParametricAtlas64.test.ts#bounds a hidden chart bump over published faces and keeps missing bounds open` checks this example with and without bounds and at the vertex limit. `src/internal/curve/engineCurve/tessellateParametricAtlas64.test.ts#charges canonical displacement and fan vertices to the final chart bound` checks a split edge and a displaced boundary. Both failed before interval support and passed afterward. `src/internal/curve/engineCurve/tessellateParametricAtlas64.test.ts#checks the published chart at the tolerance and withholds proof for a missing face` passed at and beside the target, with a rounded metre coordinate and with one face missing. The proof requires the supplied bounds to cover the original chart and the error in its point evaluations.

`src/internal/curve/engineCurve/settleAtlasSteps64.test.ts#divides an S-shaped line that crosses its chord in the middle` and `src/internal/curve/engineCurve/settleAtlasSteps64.test.ts#divides a saddle whose lattice lines are straight` check the quarters and the twist. `src/internal/curve/engineCurve/tessellateParametricAtlas64.test.ts#omits exactly the faces whose published corners are collinear` checks the omission. They passed before the admission change. `src/internal/curve/engineCurve/tessellateParametricAtlas64.test.ts#rejects fractional and unsafe lattice counts before reading any chart` and `src/internal/curve/engineCurve/tessellateParametricAtlas64.test.ts#keeps a four-vertex neighbour when the other chart needs at least six vertices` failed before the fix. After the fix both passed together with the seam, omission and tangent-read cases. Adding a diagnostic per sampled chart later broke the order for the neighbour case. Restoring the shared qualification and returning individual verdicts separately restored both orders.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Bounded planning uses only the supplied enclosures and no point evaluations. Otherwise the points read while choosing the steps serve the mesh as well. `src/internal/curve/engineCurve/settleAtlasSteps64.test.ts#reads each point of the chart once over all rounds and both ways` checks that and passed on this source. All tables belong to the request. A replaced and restored callback is read from the start.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.triangulateParameterCell64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A cell beside a finer neighbour has extra points on one side. [emit](../../../src/internal/curve/engineCurveBicubicAtlasEmit64/emit.ts) and [tessellateLocalHermite64](../../../src/internal/curve/engineCurve/tessellateLocalHermite64.ts) ask [triangulateParameterCell64](../../../src/internal/curve/engineCurve/triangulateParameterCell64.ts) to cover such a cell with triangles over the given points. The rule holds for any rectangle with points on its sides, and the payload of a point is returned untouched.

`src/internal/curve/engineCurve/triangulateParameterCell64.test.ts#splits the rectangle edge at a side sample and keeps the area` and `src/internal/curve/engineCurve/triangulateParameterCell64.test.ts#refuses a short, degenerate or interior perimeter` check the cover and the refusals. They passed on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. N points are read once and give N − 2 triangles. A read per triangle corner makes 3(N − 2). No mass is summed.
- Shape construction: Reviewed and applied. N − 2 is the fewest triangles that cover a perimeter of N points. No point is added inside.
- Spatial queries: Reviewed. The last triangle on each side is remembered as the likely place of the next side point. A scan replaces a wrong guess, so the result does not depend on it.
- Coupling: Reviewed. The bottom and top advance together in one pass. Each side then divides only its own triangle.
- Numerical decisions: Reviewed. Coordinates are compared exactly with the rectangle, so a point is on a side or the cell is refused.
- Approximation: Reviewed. The triangles cover the parameter cell exactly. The distance to the surface comes from the bound of the cell, which holds for every triangulation with corners on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`src/internal/curve/engineCurve/triangulateParameterCell64.test.ts#reads each coordinate pair once while partitioning sides in a single pass (NM6)` limits the reads and passed on this source. Coordinates and side guesses belong to the call. A side point that is added and removed again leaves the first triangles.

- satisfied: true
