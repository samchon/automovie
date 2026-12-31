# src/geometry/loft/IAutoMovieViewAxis.ts#IAutoMovieViewAxis.IAxis.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

An axis gives the section plane at a station: an origin in world millimetres and two unit chart axes. Straight, horizontal, level, parallel, curved and jointed axes answer the same call.

[IAutoMovieViewAxis.IAxis](../../../src/geometry/loft/IAutoMovieViewAxis.ts) is implemented by [fixedAxis](../../../src/internal/surface-frame/engineViewAxis/fixedAxis.ts), [prepareOriginAxis](../../../src/internal/surface-frame/engineViewParallelAxis/prepareOriginAxis.ts), [minimal](../../../src/internal/surface-frame/engineViewAxis/minimal.ts) and [engineViewJointedPath/create](../../../src/internal/surface-frame/engineViewJointedPath/create.ts). Level and parallel axes share one of them. [rollViewAxis](../../../src/internal/view-loft-inputs/rollViewAxis.ts) wraps any axis in a turn about its normals, and [readSectionFrame](../../../src/internal/section-form/readSectionFrame.ts) reads any axis. Neither knows the kind of the axis. [prepareLoftForm](../../../src/internal/section-form/prepareLoftForm.ts) places the sections of any loft with that reader, and [meshLoftWithSeam](../../../src/internal/part-model/meshLoftWithSeam.ts) draws a loft that a seam joins with it.

`src/geometry/loft/IAutoMovieViewAxis.test.ts#IAxis.at and IAxis.jet satisfy frame orthonormality, analytic derivative accuracy, and root/angle reparameterization` reads an axis of every kind from the results of its factory and checks the two chart axes at one station. The axis owner reports a focused local pass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A frame is read without its derivatives where a law can separate them. No ring, mesh or mass is built.
- Shape construction: Reviewed and rejected. The answer is one plane.
- Spatial queries: Reviewed and applied. An axis with knots finds its span by bisection over the ordered stations. A curved axis takes two bisections, one over its knots and one over its transport nodes.
- Coupling: Reviewed and applied. A coordinate that shares its outline with another copies its value, and coordinates that share a station map convert the station once.
- Numerical decisions: Reviewed and rejected. No geometric sign is decided at a read. Directions were admitted when the axis was prepared.
- Approximation: Reviewed and applied. Fixed, level and parallel axes follow closed forms, and so do the directions of a jointed axis. The origin inside a turn comes from [integrateTurnRotation](../../../src/internal/surface-frame/engineViewJointedPath/integrateTurnRotation.ts), whose truncation is below 1e-13 of the length that it reads. A turn of at most one revolution reads no more than its half, because a place past the middle is the closed form of the whole turn less the rest. A place there takes at most 20 points. The path is declared C2, so the places must agree to rounding where the panels or the reading end change. No test shows that fewer points would break this. A curved axis is carried by double reflection over nodes whose summed twist is bounded by [0.05 degrees](../../../src/internal/surface-frame/engineViewAxis/TRANSPORT_TWIST.ts) when it is prepared.

Both bounds are derived beside the functions that apply them. `src/internal/surface-frame/engineViewJointedPath/integrate.test.ts#places every eighth of a turn where the exact integral of its law does` compares places inside a turn with an exact integration, within 1e-12 of the turn's arclength. `src/internal/surface-frame/engineViewJointedPath/integrate.test.ts#evaluates full-turn series and scalar-collapsed partial quadrature matching 80-node oracle` keeps complete and partial turns within 1e-13 of 80 nodes. `src/internal/surface-frame/engineViewJointedPath/integrate.test.ts#keeps the path continuous where the panels change and where the reading changes ends` checks the places beside each change. `src/geometry/surface/AutoMovieGeometryViewAxis.test.ts#divides the pieces of a twisting curve until its chart keeps the budget and leaves a flat one whole` compares the chart of a curved axis with one carried over much shorter pieces, within 0.05 degrees. The axis owner reports a focused local pass.

The finer chart comes from the same transport, so no case compares a curved axis with another method. No case counts the span reads of an axis with shared outlines.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each factory prepares its knots, splines and nodes once and reads only those later. A changed knot or direction needs a new axis. An axis writes nothing while it is read, so the order of the reads does not matter.

`src/geometry/loft/IAutoMovieViewAxis.test.ts#IAxis.at avoids derivative work, reuses prepared axis tables, and preserves edit/undo parity` counts the reads of the source knots of a level and a curved axis. For the level axis it also compares an edit with its undo. The axis owner reports a focused local pass.

- satisfied: true

# src/geometry/loft/IAutoMovieViewAxis.ts#IAutoMovieViewAxis.IAxis.jet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

An axis can give the frame together with its first two derivatives by station, or by a root or angle coordinate of an outline. It returns null where the coordinate has no derivative or the station lies outside it. The member is optional, so a caller must handle an axis without it.

[IAutoMovieViewAxis.IAxis](../../../src/geometry/loft/IAutoMovieViewAxis.ts) is implemented by the files named for `at`. [AutoMovieGeometryViewAxisJet](../../../src/geometry/surface/AutoMovieGeometryViewAxisJet.ts) converts station derivatives to the asked coordinate for the fixed, curved and jointed axes. Level and parallel axes convert each outline themselves. A rolled axis adds its turn to the converted derivatives of the axis it wraps.

The proof of a visual seam between two lofts asks for it. [AutoMovieGeometryModel.realizePartAppearance](../../../src/model/AutoMovieGeometryModel.ts) serves the part model queries of the compiler. Its [implementation](../../../src/internal/part-model/realizePartAppearance.ts) proves each requested seam with [provePartSeam](../../../src/internal/part-model/provePartSeam.ts), and [evaluateLoftBoundaryEnd](../../../src/internal/part-model/evaluateLoftBoundaryEnd.ts) reads the rates of each of the two ends once through [readSectionRates](../../../src/internal/section-form/readSectionRates.ts).

The end needs the plane, the direction in which the axis leaves it, and how the chart axes turn there. These give the slope of the wall and the side on which the loft lies. The reader takes any axis and does not know its kind. It asks for the station form first. Where that is null, as at the pole of an outline, it asks for the root whose pole is that end, because the rate by the root is finite there. At both poles the root increases with station. Normalizing the origin rate by the absolute advance through the section plane therefore keeps its direction at either end. The second derivatives stay unread. An end without any rate still gives its plane, from which a seam of places alone can be proved.

An angle coordinate serves an outline that is stated over an angle with a pole at each end.

`src/geometry/loft/IAutoMovieViewAxis.test.ts#IAxis.at and IAxis.jet satisfy frame orthonormality, analytic derivative accuracy, and root/angle reparameterization` compares the first derivatives of every kind of axis with differences, within 1e-5 and for a jointed axis inside its turn. It also asks each axis for a root coordinate, inside its domain and outside. The axis owner reports a focused local pass.

`src/internal/section-form/readSectionRates.test.ts#tells for each metre how far the plane moves and how fast its axes turn` compares the rates of a curved axis with their closed form at two sizes.

`src/internal/section-form/readSectionRates.test.ts#has no rate where the origin leaves a pole within the section plane`

`src/internal/part-model/evaluateLoftBoundaryEnd.test.ts#at the pole of its outlines a wall runs along the way of its axis, whatever its taper` checks the same increasing derivative (0.75, 1, 0) and opposite outward directions at the two poles. The two rate cases and all four boundary cases passed locally.

`src/internal/part-model/evaluateLoftBoundaryEnd.test.ts#both ends of an axis that turns by 113 degrees face away along its own tangent`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One call gives the value and both derivatives. No neighbouring section is sampled and no mass is computed. The seam end formerly read five frames for differences. It now makes one call, and a second one only where the rate by station is not finite. Its second derivatives cost a few products beside the shared sample.
- Shape construction: Reviewed and rejected. The answer is one plane and its rates.
- Spatial queries: Reviewed and applied. Outlines with one station map share the located span of the first. Separate reads of the value and each derivative would search the span three times per outline.
- Coupling: Reviewed and applied. A curved axis derives the rates of its chart axes from the tangent and its two derivatives, because an axis without twist changes only along the tangent.
- Numerical decisions: Reviewed and applied. A speed of zero, an overflowing speed or an overflowing derivative returns null. No sign is decided.
- Approximation: Reviewed and applied. All derivatives are analytic. The value is the frame that `at` returns, and the rates differentiate the law without twist at that frame.

The public case compares first derivatives with differences only. The second derivatives, the chain rule of the second order and the refusals of an overflow have no independent control here.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared axis serves every coordinate, so a changed coordinate needs no new axis. A changed knot does. The public reuse case compares the derivatives of a level axis with those of a fresh axis after an edit is undone. The axis owner reports a focused local pass.

- satisfied: true

# src/geometry/loft/IAutoMovieViewAxis.ts#IAutoMovieViewAxis.IAxis.marks

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

An axis can name the stations that part it into smooth pieces. A drawing probes a wall between the stations of its sections. A knot or a joint between two sections can leave every probe on the chord, and the wall would then be drawn straight across the bend.

[IAutoMovieViewAxis.IAxis](../../../src/geometry/loft/IAutoMovieViewAxis.ts) declares the member. A curved axis from [minimal](../../../src/internal/surface-frame/engineViewAxis/minimal.ts) names its knots, and [jointed](../../../src/internal/surface-frame/engineViewAxis/jointed.ts) names both ends of each turn. Level and parallel axes from [prepareOriginAxis](../../../src/internal/surface-frame/engineViewParallelAxis/prepareOriginAxis.ts) name the knots and turning points of their outlines. They also name stations that keep a bend from hiding between the probes, because an outline that only rises can meet its chord at both quarters and the middle. [findHiddenBends](../../../src/internal/curve/engineViewOutline/findHiddenBends.ts) finds these for the drawn range and the deviation that the drawing allows. All three numbers are in millimetres, as the stations of the axis are. [rollViewAxis](../../../src/internal/view-loft-inputs/rollViewAxis.ts) adds the start and the end of its turn. Straight and horizontal axes have one law and omit the member.

[mergeAxisMarks](../../../src/internal/view-loft-inputs/mergeAxisMarks.ts) adds the marks to the stations of a wall and does not know the kind of the axis. It takes metres and converts the range, the deviation and the marks once. [prepareLoftForm](../../../src/internal/section-form/prepareLoftForm.ts) divides every wall of a loft at these stations, and [modelDrawingMesh](../../../src/internal/model-form/modelDrawingMesh.ts) draws the lofts of models from it. [meshLoftWithSeam](../../../src/internal/part-model/meshLoftWithSeam.ts) does the same for a loft that a seam joins.

The axis owner reports focused local passes for the roll and merged marks. All seven `mergeAxisMarks` cases passed locally with the repaired row division.

`src/internal/view-loft-inputs/rollViewAxis.test.ts#marks the start and the end of the roll among the marks of the axis it turns`

`src/internal/view-loft-inputs/mergeAxisMarks.test.ts#draws the bends of a loft whose every quarter lies on the chord`

`src/internal/view-loft-inputs/mergeAxisMarks.test.ts#gives a loft a section plane at both ends of a turn between its two sections`

`src/internal/view-loft-inputs/mergeAxisMarks.test.ts#draws a drift that only rises and yet meets its chord at both quarters and the middle`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The stations are computed only when they are asked for. No frame, ring or mass is computed.
- Shape construction: Reviewed and applied. The laws of the axis give the places at which it changes, so no dense sampling has to look for them. A piece of an outline is halved only while the bound of its hidden bend exceeds a third of the deviation.
- Spatial queries: Reviewed and applied. Hidden bends are searched only inside the drawn range. Every knot and joint is part of the answer, so none of them is skipped.
- Coupling: Reviewed and applied. Coordinates that share an outline are searched once.
- Numerical decisions: Reviewed and applied. The turning points of a natural outline are the roots of a quadratic in each span. A span whose coefficients overflow is solved at a smaller scale with the same roots. A quintic span has up to four turning points, which [rootsViewPolynomial](../../../src/internal/exact-polynomials/rootsViewPolynomial.ts) isolates. The bound of a hidden bend is read from the coefficients of the piece. Next to a pole, where the derivatives by the station grow without limit, a separate bound uses the powers away from the pole.
- Approximation: Reviewed and applied. For level and parallel axes with fixed chart directions, [prepareDrawnLoop](../../../src/internal/section-form/prepareDrawnLoop.ts) adds a cubic in station between section or guide marks. It adds no interpolation error to the cubic through the ends and quarters. On each piece resolved by `findHiddenBends`, each origin coordinate contributes at most a third of the deviation. Where both quarters pass the chord check, the cubic's transverse displacement is at most 4/3 of the deviation. The three coordinate errors together add at most √3/3, giving less than 1.92 deviations perpendicular to the chord line. This covers station, root and angle coordinates and changing sections.

This estimate assumes distinct marks survive merging and subdivision resolves the outline. It excludes a range overflow or a piece without a representable midpoint. A roll rotates the chart axes within the plane. Curved and jointed axes rotate the plane itself. Their marks separate laws, but a wall in a rotating frame need not be cubic. The estimate gives no bound on such walls, travel beyond a chord end or triangle interiors.

[divideSweepRows](../../../src/internal/sweep-form/divideSweepRows.ts) measures probes against the finite chord and checks the interpolating cubic along it in both directions. Even a line that advances at first can retreat past its start between probes. The check evaluates the local minimum when the cubic can become negative. The limit of 256 intervals per marked stretch can leave a larger miss.

`src/internal/sweep-form/divideSweepRows.test.ts#draws a wall that runs back past both of its ends to its full reach` checks nine rings against the quintic's extrema. `src/internal/sweep-form/divideSweepRows.test.ts#draws a wall that runs back only between its end and its first quarter` checks seven rings on a cubic with either sign. `src/internal/sweep-form/divideSweepRows.test.ts#draws a wall that first advances and then passes its start between probes` checks the interior retreat in either traversal order. It failed when the solver ignored an initial positive slope. All three passed locally after the correction.

These cases sample the distance of each wall line from its drawn chords and require at most two deviations.

`src/internal/view-loft-inputs/mergeAxisMarks.test.ts#draws an origin whose three coordinates all bend and which meets its chord at every probe`

`src/internal/view-loft-inputs/mergeAxisMarks.test.ts#draws an origin over an angle that meets its chord at both quarters and the middle`

`src/internal/view-loft-inputs/mergeAxisMarks.test.ts#draws an origin over a root beside sections that change`

`src/internal/curve/engineViewOutline/findHiddenBends.test.ts#needs nothing where the outline is a cubic of the station` asks for no station where none is needed.

`src/geometry/surface/AutoMovieGeometryViewAxis.test.ts#marks where a level origin turns back, where a curve has its knots and where a jointed path starts and ends a turn` compares the marks with the knots, joints and crest of three axes. The axis owner reports a focused local pass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call reads the prepared axis and returns an array that the caller owns. A change to that array does not reach the axis. A changed knot needs a new axis and gives new marks. The marks depend on the declaration, the drawn range and the deviation alone, so an undo gives the former ones. The axis keeps no list, because one drawing asks once for each wall, and walls may differ in their range. The case named above empties the returned array of a curved axis and reads the marks again. No case checks an edit and its undo.

- satisfied: true
