# src/geometry/sweep/IAutoMovieSweepTransport.ts#IAutoMovieSweepTransport.update

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The update compiles the written points and directions into a curve and, if asked, the frames along it. It throws if all points lie in one place.

[IAutoMovieSweepTransport.update](../../../src/geometry/sweep/IAutoMovieSweepTransport.ts) is implemented by [transportSweepSpine](../../../src/internal/sweep-form/transportSweepSpine.ts) and calls `updateChecked` once, so both compile the same curve and frames.

The input is the written arrays of the handle, for any path with two different points. After the call the handle answers `length`, `point`, `tangent` and `frame`. A caller that only needs a usable path gets an error for a path without one. The operation drops the warnings about a path that doubles back or repeats a point. A caller that has to report them uses `updateChecked`, as [loadSweepSpine](../../../src/internal/sweep-form/loadSweepSpine.ts) does.

The path is a static curve in metres and belongs to the shapes of Geometry. No rule names what is swept along it.

`src/geometry/sweep/IAutoMovieSweepTransport.test.ts#update, updateChecked, length, point, tangent and frame satisfy contract across scales and clamped inputs` covers the throw. The focused local check passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The caller chooses frames for the whole path, for its start or none. No mesh and no mass is computed.
- Shape construction: Reviewed and rejected. The operation adds nothing to `updateChecked`, whose curve and frames are described there.
- Spatial queries: Reviewed and rejected. The points are ordered.
- Coupling: Reviewed and rejected. All dependencies belong to `updateChecked`.
- Numerical decisions: Reviewed and rejected. The operation only turns a refusal into an error.
- Approximation: Reviewed and rejected. The bound on the frames belongs to `updateChecked`.

One update takes the work of one `updateChecked`. `src/internal/sweep-form/transportSweepSpine.test.ts#restores a frame after clearing end directions, undoing a normal edit and rejecting a path` compares the frames of an updated handle with those of a fresh one compiled from the same controls. The focused local check passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The handle keeps its arrays between updates. A changed point, normal or end direction needs one update. The case below compares an edit and its undo with a fresh handle. The focused local check passed.

`src/geometry/sweep/IAutoMovieSweepTransport.test.ts#reuses preallocated buffers across repeated updates and queries, skips reflections on planar spines, and matches fresh after edit/undo`

- satisfied: true

# src/geometry/sweep/IAutoMovieSweepTransport.ts#IAutoMovieSweepTransport.updateChecked

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The operation compiles the path and tells where it doubles back, where points fall together and where the normal gives no first axis. Such a path still gets a curve. It fails only if all points lie in one place, and the handle then keeps its earlier count and scale.

[IAutoMovieSweepTransport.updateChecked](../../../src/geometry/sweep/IAutoMovieSweepTransport.ts) is implemented by [transportSweepSpine](../../../src/internal/sweep-form/transportSweepSpine.ts). [prepareSweepSpine](../../../src/internal/sweep-form/prepareSweepSpine.ts) uses it for every round spine and passes the findings on with the authored point index.

The focused local check passed.

`src/internal/sweep-form/transportSweepSpine.test.ts#goes on where the path turns back, with a square section and the first axis kept`

`src/internal/sweep-form/transportSweepSpine.test.ts#counts points that fall together once`

`src/internal/sweep-form/transportSweepSpine.test.ts#takes a first axis across the path where the normal runs along it`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Without frames no axis is carried. With the start frame alone, which a fixed orientation needs, one tangent and one projection are taken and no table is built. No mesh or mass is computed.
- Shape construction: Reviewed and applied. The curve has one cubic per pair of different points. When every coordinate contributing to the first axis is constant along every cubic, the axis is constant and the transport needs only its first entry. An oblique planar path can still require a table.
- Spatial queries: Reviewed and rejected. The points and the segments are ordered.
- Coupling: Reviewed and applied. The velocity at an inner point serves both segments beside it. The frames follow the compiled curve in order, and each step starts from the axis of the step before it.
- Numerical decisions: Reviewed and applied. All coordinates are scaled by a power of two where their squares could vanish or overflow. A turn back is decided by the cosine of two chords within 1e-12. No exact sign is used.
- Approximation: Reviewed and applied. Each step carries the axis by a double reflection, whose twist [boundReflectionTwist](../../../src/internal/surface-frame/engineViewAxis/boundReflectionTwist.ts) bounds from the velocity of the cubic. A step is halved until its bound keeps to its share of [0.05 degrees](../../../src/internal/surface-frame/engineViewAxis/TRANSPORT_TWIST.ts) over the whole path, a tenth of the half degree that a drawn pose may miss. The bound also covers places inside the step.

A segment takes at most 64 accepted steps and at most 134 trials, because a trial is repeated only after a halving and at most six halvings are open at a time. The former table took 64 steps on every segment without any bound on the twist. A step doubles again where the bound allows it.

Beside a cusp or a turn too tight for the bound, a step of 1/64 of the segment is taken without proof. The public documentation of `frame` states that exception.

The two numbers above follow from the source only. These cases cover the frames and passed locally.

- `src/internal/sweep-form/transportSweepSpine.test.ts#keeps the section axis of a helix within the twist budget of a much finer transport` turns the axis by the least angle between 4097 directions of the path. That method first meets the closed form of three helices. The transport must stay within 0.05 degrees of it, and two steps per segment of the same method must not.
- `src/internal/sweep-form/transportSweepSpine.test.ts#carries a smooth path in less work than 64 directions per segment` compares the square roots of one update with those of a uniform table's directions alone.
- `src/internal/sweep-form/transportSweepSpine.test.ts#a constant section axis needs no sampled transport, including after editing a bend` allows two square roots per chord, one for the first tangent and two for the first axis. A path that leaves the plane must exceed that.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The curve arrays are allocated once per handle. The frame table starts with one entry. It grows to 16 entries per segment at the first path that needs more, and doubles after that. Any changed input rebuilds the whole curve and its frames. No number of the former curve enters the new one, so an undo gives the former bits.

`src/geometry/sweep/IAutoMovieSweepTransport.test.ts#reuses preallocated buffers across repeated updates and queries, skips reflections on planar spines, and matches fresh after edit/undo` allows the four tables that 64 steps per segment can need and no allocation once both curved paths have been carried. It compares the restored path with a fresh handle. The focused local check passed. No case is known to make the table grow twice.

- satisfied: true

# src/geometry/sweep/IAutoMovieSweepTransport.ts#IAutoMovieSweepTransport.length

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The length is the sum of the distances between consecutive different points, in metres. It is the scale of the chord shares and not the arc length of the curve.

[IAutoMovieSweepTransport.length](../../../src/geometry/sweep/IAutoMovieSweepTransport.ts) is implemented by [transportSweepSpine](../../../src/internal/sweep-form/transportSweepSpine.ts). [prepareSweepSpine](../../../src/internal/sweep-form/prepareSweepSpine.ts) passes it to the prepared sweep.

`src/internal/sweep-form/transportSweepSpine.test.ts#passes through each point at its chord-length share` checks a length of three known chords. The focused local check passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A read returns one stored number. Measuring n points again would take n − 1 distances.
- Shape construction: Reviewed and rejected. No shape is needed.
- Spatial queries: Reviewed and rejected. The read has no place.
- Coupling: Reviewed and applied. The update already needs the sum to divide the chords, so it is measured once.
- Numerical decisions: Reviewed and rejected. No sign is decided. The sum is divided by the power of two that scaled the coordinates.
- Approximation: Reviewed and rejected. The polygon is the measured shape, so no quadrature is involved. The sum carries at most n roundings.

`src/internal/sweep-form/transportSweepSpine.test.ts#reads the point and tangent inside unequal chords at three scales` checks a polygon five units long at scales 1e-150, 1 and 1e150, including both scaling branches. It passed locally.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Only an update that succeeds replaces the length. After a failed update the earlier length stays, although the points have changed. The public reuse case compares the length after an edit and its undo with a fresh handle. The recovery case named for `update` also checks the length immediately after an all-coincident path fails.

- satisfied: true

# src/geometry/sweep/IAutoMovieSweepTransport.ts#IAutoMovieSweepTransport.point

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A read writes the place of the curve at a share of the chord length. Shares outside the spine read its ends. Exactly three numbers are written at the given offset.

[IAutoMovieSweepTransport.point](../../../src/geometry/sweep/IAutoMovieSweepTransport.ts) is implemented by [transportSweepSpine](../../../src/internal/sweep-form/transportSweepSpine.ts). A fixed orientation in [orientSweep](../../../src/internal/sweep-form/orientSweep.ts) reads the origin of each of its sections with it.

The focused local check passed.

`src/geometry/sweep/IAutoMovieSweepTransport.test.ts#update, updateChecked, length, point, tangent and frame satisfy contract across scales and clamped inputs`

`src/internal/sweep-form/transportSweepSpine.test.ts#passes through each point at its chord-length share`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A read evaluates one cubic for three coordinates. It takes no tangent, frame, ring or mass.
- Shape construction: Reviewed and rejected. The place comes from the curve and not from a sampled line.
- Spatial queries: Reviewed and applied. One bisection over m places finds the segment in at most ⌈log₂m⌉ + 1 reads. A walk could read all m.
- Coupling: Reviewed and applied. The three coordinates share the segment and the four weights.
- Numerical decisions: Reviewed and rejected. No sign is decided. The ends of a segment return the stored points without arithmetic.
- Approximation: Reviewed and rejected. The cubic is the stated curve. The offset from the first end is added last, so a translated flat path stays flat.

The unequal-chord case named for `length` compares each span's middle with the closed form for perpendicular chords of lengths one and four. Their middles occur at shares 0.1 and 0.6.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A read uses the compiled places and coefficients and builds nothing. An update after a changed point replaces them. The public reuse case compares places after an edit and its undo with a fresh handle.

- satisfied: true

# src/geometry/sweep/IAutoMovieSweepTransport.ts#IAutoMovieSweepTransport.tangent

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A read writes the unit direction in which the path goes on. Where the path turns back, that is the outgoing direction.

[IAutoMovieSweepTransport.tangent](../../../src/geometry/sweep/IAutoMovieSweepTransport.ts) is implemented by [transportSweepSpine](../../../src/internal/sweep-form/transportSweepSpine.ts). The frames use the same calculation inside the file, and `frame` returns the direction as the normal of its plane.

The input is a share of the chord length of any compiled path. The result is the direction alone, also from a handle that was compiled without frames, where `frame` throws. A request for the direction therefore needs no carried axis. The direction of a static curve belongs to the shapes of Geometry, and no rule names what follows the path.

The focused local check passed.

`src/internal/sweep-form/transportSweepSpine.test.ts#turns the start direction to an authored end tangent`

`src/internal/sweep-form/transportSweepSpine.test.ts#goes on where the path turns back, with a square section and the first axis kept`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A read takes one derivative and no place, frame or mass.
- Shape construction: Reviewed and rejected. No shape is needed.
- Spatial queries: Reviewed and applied. One bisection finds the segment. At an inner point it takes the segment that starts there.
- Coupling: Reviewed and applied. The three components share the segment, the weights and one length.
- Numerical decisions: Reviewed and applied. A speed no longer than the rounding of the coordinates counts as zero. The direction then comes from the acceleration, and from the chord if that vanishes too. At most three lengths are taken.
- Approximation: Reviewed and rejected. The direction is the analytic derivative of the curve. It is not a difference of two places.

The unequal-chord case named for `length` checks the directions (13, −2, 0) and (−1, 14, 0) after normalization at the two span middles.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A read uses the compiled coefficients and builds nothing. A changed end direction needs an update, which first writes the plain end derivatives again and then applies the stated directions. A cleared direction therefore leaves no trace. The recovery case named for `update` sets and clears both end directions, then compares the frame normals with a fresh handle.

- satisfied: true

# src/geometry/sweep/IAutoMovieSweepTransport.ts#IAutoMovieSweepTransport.frame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A read writes the origin, two section axes and the normal. The first axis follows the path without turning about it. A handle without frames throws, and a handle with the start frame alone throws at any later place.

[IAutoMovieSweepTransport.frame](../../../src/geometry/sweep/IAutoMovieSweepTransport.ts) is implemented by [transportSweepSpine](../../../src/internal/sweep-form/transportSweepSpine.ts). [orientSweep](../../../src/internal/sweep-form/orientSweep.ts) reads it for every carried section of a sweep.

The focused local check passed.

`src/geometry/sweep/IAutoMovieSweepTransport.test.ts#update, updateChecked, length, point, tangent and frame satisfy contract across scales and clamped inputs`

`src/internal/sweep-form/transportSweepSpine.test.ts#frames a straight spine with the normal's part off the tangent`

`src/internal/sweep-form/transportSweepSpine.test.ts#refuses points that are all one place, and frames it lacks`

`src/internal/sweep-form/transportSweepSpine.test.ts#carries the frame of the start alone where nothing else is asked`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A place with a table entry copies it. Elsewhere the handle evaluates one cubic and either copies the constant axis or carries the previous one to the new tangent. No ring or mass is computed.
- Shape construction: Reviewed and rejected. The result is one plane.
- Spatial queries: Reviewed and applied. One bisection finds the segment and a second finds the entry before the place, in at most seven reads for the 65 entries a segment can have.
- Coupling: Reviewed and applied. The place and the direction share the located segment. The second axis is the cross product of the normal and the first axis.
- Numerical decisions: Reviewed and applied. Two entries in one place have no chord, so the axis turns by the least angle between their normals. At a full turn back the axis is kept, because every reflection direction would be arbitrary. No exact sign is used.
- Approximation: Reviewed and applied. The axis is off by at most 0.05 degrees about the path over its whole length, with the exception stated for `updateChecked`. The reflection from the last entry to an inner place is covered by the bound of that step.

Unit lengths and right angles cannot show a twist. The helix case named for `updateChecked` reads 129 places, at the points of the spine and between them, against a much finer transport. A deliberately coarse one must exceed the bound. The focused local check passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reads share the table of the last update and never extend it. A changed point, normal or end direction needs an update, which carries the axes again from the first entry. The public reuse case compares frames after an edit and its undo with a fresh handle for points only. The recovery case named for `update` changes the normal, restores it after a failed update and checks four frames against a fresh handle.

- satisfied: true
