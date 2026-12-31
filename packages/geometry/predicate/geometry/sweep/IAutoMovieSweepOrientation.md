# src/geometry/sweep/IAutoMovieSweepOrientation.ts#IAutoMovieSweepOrientation.update

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Stations can state an absolute rotation of the section plane. The update turns each stated rotation into a turn relative to the carried frame, or to the start frame if the orientation is fixed. A station without one keeps the frame.

[IAutoMovieSweepOrientation.update](../../../src/geometry/sweep/IAutoMovieSweepOrientation.ts) is implemented by [orientSweep](../../../src/internal/sweep-form/orientSweep.ts). [prepareSweep](../../../src/internal/sweep-form/prepareSweep.ts) writes the rotations and updates once. The spine must be compiled first.

The focused local check passed.

`src/geometry/sweep/IAutoMovieSweepOrientation.test.ts#update skips ungiven rotations, preserves orthonormal clamped frames, and avoids heap allocations`

`src/internal/sweep-form/orientSweep.test.ts#meets each given station rotation and blends the turn between`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. For g stated rotations a carried orientation reads g frames. A fixed orientation reads the start frame alone. No section is drawn and no mass is computed.
- Shape construction: Reviewed and rejected. The result is one quaternion per station.
- Spatial queries: Reviewed and rejected. The station index names its place on the spine.
- Coupling: Reviewed and applied. All fixed stations share one inverse of the start frame, so g conversions become one. Each carried station has its own frame and needs its own inverse.
- Numerical decisions: Reviewed and rejected. No geometric sign is decided. A zero quaternion is refused before by `prepareSweep`.
- Approximation: Reviewed and rejected. The turns are exact up to the rounding of a product and two normalizations.

`src/internal/sweep-form/orientSweep.test.ts#holds the fixed start plane and the end stations' rotations beyond them` bounds the frame reads of a fixed orientation. No case counts them for a carried one or compares scaled and negated quaternions.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The handle owns its turns and scratch memory and allocates nothing at an update. A changed rotation, flag or spine needs one update of all stations. The update writes every turn again from the stated rotations, so an undo gives the former bits. The public case compares an edit and its undo with a fresh handle for a carried and a fixed orientation. The focused local check passed.

`src/geometry/sweep/IAutoMovieSweepOrientation.test.ts#update edit-and-undo produces bit-exact parity with a fresh compiler`

- satisfied: true

# src/geometry/sweep/IAutoMovieSweepOrientation.ts#IAutoMovieSweepOrientation.frame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A read writes the origin, both section axes and the normal at a share of the spine. The turns of the stations are blended between them and held beyond the first and the last. A fixed orientation keeps the start axes while the origin follows the spine.

[IAutoMovieSweepOrientation.frame](../../../src/geometry/sweep/IAutoMovieSweepOrientation.ts) is implemented by [orientSweep](../../../src/internal/sweep-form/orientSweep.ts). [prepareSweep](../../../src/internal/sweep-form/prepareSweep.ts) places every ring of a sweep with it, and [meshSweep](../../../src/internal/sweep-form/meshSweep.ts) draws those rings for model forms.

A fixed or turned plane can lie along the spine or face back against it. [findSweepReversal](../../../src/internal/sweep-form/findSweepReversal.ts) compares each step between two drawn rings with the normals of both. `meshSweep` asks for this only if the orientation is fixed or a station states a rotation. If the step advances along neither normal, it returns the mesh with an error that names the share of the spine at the first such ring. [modelDrawingMesh](../../../src/internal/model-form/modelDrawingMesh.ts) then gives no drawing. The spine between two rings is not compared.

At a mitred corner `prepareSweep` slides each point of a carried section along the arriving path into the plane that halves the turn, also where a station tilts the section. A fixed section stays in its own plane there, because both lengths run through it.

`src/internal/sweep-form/meshSweep.test.ts#tells where a fixed section moves within its plane or back through it, and gives a model form no drawing` checks the share of the spine, the kept mesh and warning, and the error of the model form.

`src/internal/sweep-form/meshSweep.test.ts#tells station axes that lie along the spine or face back, and gives a model form no drawing` does the same for stated axes.

`src/internal/sweep-form/meshSweep.test.ts#tells a section that faces back before a bend too tight for it` checks the order of two independent errors.

`src/internal/sweep-form/meshSweep.test.ts#draws fixed and turned sections that keep facing along the spine` compares two volumes with the projected area times the length, and draws both as model forms.

`src/internal/sweep-form/meshSweep.test.ts#lets chosen rows span a half circle of a carried section` detects a check that is not limited to fixed and turned sections.

`src/internal/sweep-form/meshSweep.test.ts#mitres a slanted section in the plane that halves the turn` compares the corner with the two planes that meet there.

The focused local check passed.

`src/geometry/sweep/IAutoMovieSweepOrientation.test.ts#update skips ungiven rotations, preserves orthonormal clamped frames, and avoids heap allocations`

`src/internal/sweep-form/orientSweep.test.ts#passes the carried frame through when no station is turned`

`src/internal/sweep-form/orientSweep.test.ts#holds the fixed start plane and the end stations' rotations beyond them` also records the places whose frame is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A fixed read evaluates the origin and no frame of the spine. Its spine then prepares the start frame alone, where a carried spine prepares up to 64 steps per segment. A read without any stated rotation makes no quaternion.
- Shape construction: Reviewed and rejected. The result is one plane.
- Spatial queries: Reviewed and applied. One bisection over the station places finds the two neighbours. Beyond the ends no search is made.
- Coupling: Reviewed and applied. The turn acts in the base frame and leaves the origin alone. It can tilt the plane as well as turn the section within it. A fixed orientation converts its start axes to a quaternion once per update and not once per read.
- Numerical decisions: Reviewed and applied. The second quaternion is negated if its product with the first is negative, so the blend takes the shorter way. No geometric sign is decided.
- Approximation: Reviewed and rejected. A normalized linear blend is the stated law between two stations. A place that equals a station takes the turn of that station without a blend.

`src/internal/sweep-form/orientSweep.test.ts#holds the fixed start plane and the end stations' rotations beyond them` allows a fixed orientation one frame per update, at the start alone. No case compares the blend with an independent matrix product.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reads share the turns of the last update and write only the destination and the scratch memory of the handle. No read changes a stated rotation. The public case repeats reads after an edit and its undo for a carried and a fixed orientation.

- satisfied: true
