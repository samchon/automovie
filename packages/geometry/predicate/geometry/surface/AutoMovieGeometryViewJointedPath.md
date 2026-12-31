# src/geometry/surface/AutoMovieGeometryViewJointedPath.ts#AutoMovieGeometryViewJointedPath.create

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[create.ts](../../../src/internal/surface-frame/engineViewJointedPath/create.ts) answers one request: the section plane at any station of a path of straight segments and turns. [jointed.ts](../../../src/internal/surface-frame/engineViewAxis/jointed.ts) calls it for every jointed construction axis, with and without a roll. [prepareLoftForm.ts](../../../src/internal/section-form/prepareLoftForm.ts) places the sections of a drawn loft with that axis, and Part's seam proof and seam mesh place their boundaries with it.

The path is given by its first point, direction, chart axis and turns. It names no limb, joint or model, so a pipe with two elbows and a bent arm follow the same law.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A frame costs one search, at most one partial turn and one sine and cosine pair. A station outside every turn costs no integral. The frames before and after each turn are prepared.
- Shape construction: Reviewed, nothing to apply. The reader returns frames and builds no faces.
- Spatial queries: Reviewed and applied. Turns in station order are found by binary search, in at most log2(n) + 1 comparisons for n turns. A scan needs up to n. Turns given out of order are read in their given order.
- Coupling: Reviewed and applied. Each turn starts from the frame that the previous one left, so the preparation runs once in order, with n complete integrals. Without it, a read near the end of the path would repeat all of them. One sine and cosine pair turns both the tangent and the chart.
- Numerical decisions: Reviewed, no exact predicate applies. An angular rate or a derivative that overflows in a very narrow turn gives a null jet.
- Approximation: Reviewed and applied. The orientation follows the turn's own law, so a section's rim gets no error from an angle. The angle and its rate are the share and the slope of one minimum-jerk curve, so the first derivative belongs to the frame it is given with. The truncation of a position inside a turn is below 1e-13 of the length read, as derived for `integrate`. It does not accumulate, because later turns start from the complete integral.

`src/geometry/loft/IAutoMovieViewAxis.test.ts#IAxis.at and IAxis.jet satisfy frame orthonormality, analytic derivative accuracy, and root/angle reparameterization` compares the rates inside a turn with differences of its frames. `src/geometry/surface/AutoMovieGeometryViewJointedPath.test.ts#scales lookup cleanly over many turns, reuses turn displacement across at/jet, and preserves edit/undo parity` bounds the sine and cosine pairs of a frame and requires none for a straight run. The focused local run passes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader owns copies of the first frame and of every turn. One preparation serves all stations, and a read writes nothing that another one uses. An edit of any input needs a new reader, which costs one complete integral for each turn.

`src/internal/surface-frame/engineViewJointedPath/create.test.ts#precomputes multi-turn checkpoints once in create so returned at/jet never reread turns or input vectors` counts input reads. The focused local run passes.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewJointedPath.ts#AutoMovieGeometryViewJointedPath.integrate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[integrate.ts](../../../src/internal/surface-frame/engineViewJointedPath/integrate.ts) gives the displacement along part or all of one turn. [prepare.ts](../../../src/internal/surface-frame/engineViewJointedPath/prepare.ts) needs the complete displacement to find the length that a turn takes from its segments. [create.ts](../../../src/internal/surface-frame/engineViewJointedPath/create.ts) needs it for the end of each turn and for a place inside one. All three requests state only a tangent, a turn and a length.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. No length and no angle need no rotation. A complete turn of at most one revolution needs one sine and cosine pair.
- Shape construction: Reviewed, nothing to apply. The result is one vector.
- Spatial queries: Reviewed, nothing to apply. The interval is given.
- Coupling: Reviewed and applied. The part of the tangent along the turn's axis is constant, so two scalar integrals replace three.
- Numerical decisions: Reviewed, no exact predicate applies. The number of points follows from a proved bound and not from a comparison of two results.
- Approximation: Reviewed and applied. The series for a complete turn states its truncation in [FULL_TURN_COEFFS.ts](../../../src/internal/surface-frame/engineViewJointedPath/FULL_TURN_COEFFS.ts). [integrateTurnRotation.ts](../../../src/internal/surface-frame/engineViewJointedPath/integrateTurnRotation.ts) derives a bound of 1e-13 of the length that the quadrature reads.

The path is declared twice continuously differentiable in its own arclength. A break where the panels or the reading end change would contradict that, so the 0.5% position limit does not decide the number of points. Two places count as one within 1e-12 of a figure's reach, and the bound takes a tenth of that.

`prepare` makes turns of at most half a revolution. A place within a quarter of such a turn from either end takes one panel of ten points, and any other place two. A place past the middle adds one pair for the series, so any place takes at most 21 sine and cosine pairs. Reading from the start alone would take up to four panels.

The bound was derived by hand and covers truncation, not rounding. The same bound allows an error of 4e-12 with nine points, so ten are the fewest that it supports with these panels.

`src/internal/surface-frame/engineViewJointedPath/integrate.test.ts#places every eighth of a turn where the exact integral of its law does` compares places with an exact integration of the angle's power series. `src/internal/surface-frame/engineViewJointedPath/integrate.test.ts#keeps the path continuous where the panels change and where the reading changes ends` checks both kinds of change, and `src/internal/surface-frame/engineViewJointedPath/integrate.test.ts#evaluates full-turn series and scalar-collapsed partial quadrature matching 80-node oracle` covers a tilted axis. `src/internal/surface-frame/engineViewJointedPath/integrate.test.ts#counts full and partial turn evaluations at adjacent stations and near opposite setbacks` bounds the pairs. The focused local run passes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The quadrature points and the series coefficients are constants. A call keeps nothing for the next one, so an edited and restored length gives the same bits. `prepare` and `create` each integrate a complete turn once, because `create` accepts turns from any caller and `prepare` publishes no displacement. That repeats one sine and cosine pair for each turn.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewJointedPath.ts#AutoMovieGeometryViewJointedPath.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepare.ts](../../../src/internal/surface-frame/engineViewJointedPath/prepare.ts) turns centres and half lengths into segment lengths, unit directions and dated turns. [jointed.ts](../../../src/internal/surface-frame/engineViewAxis/jointed.ts) reads it for the axis of a loft, and [runs.ts](../../../src/internal/surface-frame/engineViewAxis/runs.ts) for the straight part of each segment.

Findings name the centre or the half length at fault. A wrong count of half lengths is reported with every segment without a positive length. When there are none, every reversed corner and every bad half length is reported, and then every segment that its turns overrun. Each later judgement needs the values of the earlier one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. For n centres, n - 1 lengths, n - 2 angles and at most n - 2 complete integrals are computed. A straight corner and a refused one need no integral.
- Shape construction: Reviewed, nothing to apply. No section exists yet.
- Spatial queries: Reviewed, nothing to apply. Only neighbouring segments meet.
- Coupling: Reviewed and applied. A turn takes equal lengths from both of its segments, so one projection gives that length. A search for it would integrate the turn at every trial. Neighbouring turns meet only in the length of their common segment.
- Numerical decisions: Reviewed, no exact predicate applies. Corners within 1e-9 of a reversal are refused because their turning axis is lost to rounding. An overflowing length or station is refused.
- Approximation: Reviewed. The length a turn takes comes from the complete series of `integrate`, whose truncation is at rounding level.

`src/internal/surface-frame/engineViewJointedPath/prepare.test.ts#sets a right-angle turn back symmetrically about its centre` covers the symmetry. Shallow and nearly reversed corners have no independent control.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One preparation holds the directions and lengths that neighbouring turns share. It keeps no input and nothing between calls, so an edited and restored corner gives the values of a fresh calculation. Any edit of a centre or half length needs a new preparation.

- satisfied: true
