# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.compileSweepProfile

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`compileSweepProfile`, `interpolateMonotone`, `writeMonotoneSlopes`, `evaluateMonotoneCubic`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`compileSweepProfile`, `interpolateMonotone`) was read in full. Method: Fritsch & Carlson (1980) shape-preserving monotone cubic interpolant over strictly increasing knots spanning `0..1` with positive values; throws on an invalid span or nonpositive values. Holds no constant above 3.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10`, and its refusals in src/internal/sweep-form/compileSweepProfile.test.ts.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.fitSubdivisionLimit

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`fitSubdivisionLimit`, `stencilSubdivisionLimit`, `solveSubdivisionLimit`, `admitSubdivisionCage`, `limitSubdivisionTopologyRows`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`fitSubdivisionLimit`, `stencilSubdivisionLimit`, `solveSubdivisionLimit`) was read in full. Method: builds Halstead, Kass & DeRose (1993) Catmull-Clark limit stencils (`4`-corner quads) and solves for control positions via diagonally preconditioned BiCGSTAB (`@reference` van der Vorst 1992, `SOLVE_SUBDIVISION_LIMIT_TOLERANCE = 1e-10`), throwing on non-multiple-of-3 targets or invalid manifold quad topology.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts on scaled quad cubes (`0.1`, `1`, `10`) plus malformed target-length refusal.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.frameSweepSpine

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`frameSweepSpine`, `loadSweepSpine`, `transportSweepSpine`, `pathSweepTransport`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`frameSweepSpine`, `loadSweepSpine`, `transportSweepSpine`, `pathSweepTransport`) was read in full. Method: Yuksel, Schaefer & Keyser (2011) centripetal Catmull-Rom spine with Wang et al. (2008) double-reflection RMF `12`-float frames (`origin`, `x`, `y`, `normal`), returning structured warnings/refusals via `IAutoMovieResult`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.interpolateMonotone

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`interpolateMonotone`, `writeMonotoneSlopes`, `evaluateMonotoneCubic`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`interpolateMonotone`, `writeMonotoneSlopes`, `evaluateMonotoneCubic`) was read in full. Method: Fritsch & Carlson (1980) shape-preserving monotone cubic Hermite interpolation (open flat-extended or periodic); throws on empty, mismatched or non-increasing knots, values or period. Holds no constant above 3.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10`, and its refusals in src/internal/monotone-cubic/interpolateMonotone.test.ts.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.loadSweepSpine

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`loadSweepSpine`, `transportSweepSpine`, `refuseGeometry`, `missGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`loadSweepSpine`, `transportSweepSpine`) was read in full. Method: populates a `transportSweepSpine` buffer (`@reference` Yuksel et al. 2011 centripetal Catmull-Rom + Wang et al. 2008 double-reflection frames; `12`-float segments, `9`-float frame table) and runs `updateChecked()`, returning warnings for zero end tangents or structured refusals for `< 2` or coincident points.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.meshSweep

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure in src/internal/sweep-form (`meshSweep`, `prepareSweep`, `prepareSweepSpine`, `prepareSweepLoop`, `mitreRings`, `countSweepColumns`, `divideSweepRows`, `findSweepFold`, `skinSweep`, `emitSweepMesh`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The same closure was read in full. Method: sections paired by curve parameter on Wang et al. (2008) double-reflection frames, or on mitred frames along straight lengths. Rows are halved and columns raised until chords and diagonals keep to the stated deviation, whose default is `DRAWN_DEVIATION`. The least turn is 20 degrees between rings and between columns, with at most `2^8` rows between two marks and `512` columns. A bend tighter than its section is a finding beside the mesh. Findings name an invalid spine, station, scale or row.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10`, and in src/internal/sweep-form/meshSweep.test.ts on a ring, a pipe with a hole, a waist, a rim, a mitred rail, a tail of 20 joints and a folded bend.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.orientSweep

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`orientSweep`, `quaternionRowFromBasis`, `conjugateQuaternionRow`, `multiplyQuaternionRows`, `normalizeQuaternionRow`, `searchSorted`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`orientSweep`, `quaternion-rows/*`, `searchSorted`) was read in full. Method: Hyun et al. (2005) quaternion station rotation offsets (`4`-float quaternions, `12`-float frames, `24`-float scratch) blended via hemisphere-aligned nlerp between knots and held beyond end knots over transported or fixed start frames.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.parameterizeSweepSection

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`parameterizeSweepSection`, `prepareSketchSection`, `periodicBSplineWeights`, `cosBinary64`, `sinBinary64`, `powBinary64`, `positiveModulo`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`parameterizeSweepSection`, `prepareSketchSection`, `periodicBSplineWeights`) was read in full. Method: wrapped `[0, 1)` parameterization of sketch (`@reference` Piegl & Tiller 1997), superellipse (`4` quadrants, exponents in `[1, 20]`), polygon (`>= 3` pts), uniform periodic cubic B-spline (`>= 3` pts) and cubic Bezier (`3k` pts); throws on invalid half-axes, exponents or counts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10`, and on every section type in src/internal/sweep-form/parameterizeSweepSection.test.ts.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.pathSweepTransport

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`pathSweepTransport`, `vector`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`pathSweepTransport`, `vector`) was read in full. Method: a reader over the caller's transport. Its numerals above 3 are the offsets and length of one frame row: `12`, `6` and `9` in src/internal/sweep-form/pathSweepTransport.ts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.sampleSketchSection

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`sampleSketchSection`, `prepareSketchSection`, `GAUSS_LEGENDRE_FIVE`, `weldDistance`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`sampleSketchSection`, `prepareSketchSection`) was read in full. Method: exact line, rational-quadratic conic and cubic Bezier evaluation with `5`-point Gauss-Legendre arc-length table (`@reference` Piegl & Tiller 1997 Ch. 1.4, `1e-12` Manifold closure weld); throws on open loops, nonpositive weights or degenerate segments.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.solveSubdivisionLimit

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`solveSubdivisionLimit`, `SOLVE_SUBDIVISION_LIMIT_TOLERANCE`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`solveSubdivisionLimit`, `SOLVE_SUBDIVISION_LIMIT_TOLERANCE`, `hypotBinary64`) was read in full. Method: diagonally preconditioned BiCGSTAB (`@reference` van der Vorst 1992, SIAM J. Sci. Stat. Comput. 13(2)) per coordinate to extent-scaled `SOLVE_SUBDIVISION_LIMIT_TOLERANCE = 1e-10`, returning `0` when all targets are pinned or keeping nearest controls if unreachable.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scaled cubes (`0.1`, `1`, `10`).

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.stencilSubdivisionLimit

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`stencilSubdivisionLimit`, `identitySubdivisionStencils`, `admitSubdivisionCage`, `limitSubdivisionTopologyRows`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`stencilSubdivisionLimit`, `admitSubdivisionCage`, `limitSubdivisionTopologyRows`) was read in full. Method: builds Halstead, Kass & DeRose (1993) Catmull-Clark interior/boundary/crease limit stencil rows over `4`-corner consistently wound manifold quads; throws on non-quad faces, out-of-range indices, isolated vertices or invalid boundary valence.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts on scaled cubes (`0.1`, `1`, `10`) plus non-quad face refusal.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.transportSweepSpine

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`transportSweepSpine`, `cubicHermiteBasis`, `weldDistance`, `locateSpan`, `hypotBinary64`, `refuseGeometry`, `missGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`transportSweepSpine`, `cubicHermiteBasis`, `weldDistance`) was read in full. Method: Yuksel, Schaefer & Keyser (2011) centripetal Catmull-Rom spine (`12`-float segments) with optional Wang et al. (2008) double-reflection RMF `9`-float frame table (`REVERSAL_ROUNDING = 1e-12`, `LEAST_NORMAL_ANGLE = 1e-9`); throws when `count` is not a safe integer `>= 2` or all points coincide.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10`, and on bent and reversed paths in src/internal/sweep-form/transportSweepSpine.test.ts.

- satisfied: true
