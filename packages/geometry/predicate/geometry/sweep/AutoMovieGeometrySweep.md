# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.bufferBones

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`bufferBones`, `conjugateQuaternionRow`, `multiplyQuaternionRows`, `normalizeQuaternionRow`, `rotateVectorByQuaternionRow`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`bufferBones`, `quaternion-rows/*`, `hypotBinary64`) was read in full. Method: packed `4`-float quaternion and `3`-float origin rest-to-pose bone motion buffers copying points/directions bit-identically at rest (`reset`) and applying normalized relative rotation `q_posed * q_rest^-1` on `update`; throws on mismatched bone count or name.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10` covering rest identity copy, posed transform and reset.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.checkSweepFeature

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`checkSweepFeature`, `checkSweepFeature`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `checkSweepFeature` (src/geometry/sweep/AutoMovieGeometrySweep.ts:116) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`checkSweepFeature`, `checkSweepFeature`) was read in full. Method: the stated admission rule checking finite positive width, `>= 2` points with finite `at` in `[0, 1]`, and finite positive radii for radius features. Holds no constant beyond 0 to 2 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10` plus `NaN` width refusal.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.compileSweep

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`compileSweep`, `compileSweepResult`, `loadSweepSpine`, `sampleSweepSection`, `compileSweepGuide`, `compileSweepProfile`, `prepareSweepFeature`, `orientSweep`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`compileSweep`, `compileSweepResult`) was read in full. Method: compiles direction- or parameter-correspondence sweeps with Yuksel et al. (2011) centripetal Catmull-Rom spine, Wang et al. (2008) RMF `12`-float frames (`4`-component quaternion offsets), Gordon (1969) guide blending and Fritsch-Carlson (1980) monotone profiles; throws on refused spine, section, guide, feature or scale.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10` for both direction and parameter correspondence.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.compileSweepFeature

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`compileSweepFeature`, `prepareSweepFeature`, `cubicHermiteBasis`, `COMPILE_SWEEP_FEATURE_DENSITY`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`compileSweepFeature`, `prepareSweepFeature`, `cubicHermiteBasis`) was read in full. Method: centripetal Catmull-Rom domain path (`@reference` Yuksel, Schaefer & Keyser 2011; `COMPILE_SWEEP_FEATURE_DENSITY = 16` samples per span, `4` cubic Hermite basis weights) with `C^2` smooth vanishing radial displacement across `feature.width`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.compileSweepGuide

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`compileSweepGuide`, `compileSweepProfile`, `interpolateMonotone`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`compileSweepGuide`, `compileSweepProfile`) was read in full. Method: wraps guide angle into `[0, 2*pi)` and compiles positive Fritsch-Carlson (1980) monotone radius profile over `[0, 1]`; throws on invalid profile. Holds no constant above 3.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10` wrapping negative angles into `[0, 2*pi)`.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.compileSweepProfile

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`compileSweepProfile`, `interpolateMonotone`, `writeMonotoneSlopes`, `evaluateMonotoneCubic`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`compileSweepProfile`, `interpolateMonotone`) was read in full. Method: Fritsch & Carlson (1980) shape-preserving monotone cubic interpolant over strictly increasing knots spanning `0..1` with finite positive values; throws on invalid span, nonpositive or `NaN` values. Holds no constant above 3.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10` plus `NaN` value refusal.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.fitSubdivisionLimit

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`fitSubdivisionLimit`, `stencilSubdivisionLimit`, `solveSubdivisionLimit`, `admitSubdivisionCage`, `limitSubdivisionTopologyRows`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`fitSubdivisionLimit`, `stencilSubdivisionLimit`, `solveSubdivisionLimit`) was read in full. Method: builds Halstead, Kass & DeRose (1993) Catmull-Clark limit stencils (`4`-corner quads) and solves for control positions via diagonally preconditioned BiCGSTAB (`@reference` van der Vorst 1992, `SOLVE_SUBDIVISION_LIMIT_TOLERANCE = 1e-10`), throwing on non-multiple-of-3 targets or invalid manifold quad topology.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts on scaled quad cubes (`0.1`, `1`, `10`) plus malformed target-length refusal.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.frameSweepSpine

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`frameSweepSpine`, `loadSweepSpine`, `transportSweepSpine`, `pathSweepTransport`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`frameSweepSpine`, `loadSweepSpine`, `transportSweepSpine`, `pathSweepTransport`) was read in full. Method: Yuksel, Schaefer & Keyser (2011) centripetal Catmull-Rom spine with Wang et al. (2008) double-reflection RMF `12`-float frames (`origin`, `x`, `y`, `normal`), returning structured warnings/refusals via `IAutoMovieResult`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.holdSurfaceGirths

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `holdSurfaceGirths` holds 34 declarations (1065 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:456 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `holdSurfaceGirths` holds 34 declarations (1065 lines) and was not read in full. 7 of 34 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/surface-rig/holdSurfaceGirths.ts:86), `1e-9` (src/internal/surface-rig/holdSurfaceGirths.ts:110), `6` (src/internal/surface-rig/holdSurfaceGirths.ts:215), `0.5` (src/internal/surface-rig/GAUSS_LEGENDRE_FIVE.ts:3) (16 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `holdSurfaceGirths` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:456 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.integrateSweepVolume

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`integrateSweepVolume`, `writeSweepVolumeChanges`, `readSweepFrameChange`, `sumSweepVolume`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`integrateSweepVolume`, `writeSweepVolumeChanges`, `sumSweepVolume`) was read in full. Method: midpoint Gauss/Frenet sweep volume quadrature (`@reference` Hyun et al. 2005 section 3.1 extended with section first moments `M_x`, `M_y`) over `12`-float half-step frames (`24`-stride step span). No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10` matching analytical cylinder volume `pi * r^2 * L`.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.interpolateMonotone

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`interpolateMonotone`, `writeMonotoneSlopes`, `evaluateMonotoneCubic`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`interpolateMonotone`, `writeMonotoneSlopes`, `evaluateMonotoneCubic`) was read in full. Method: Fritsch & Carlson (1980) shape-preserving monotone cubic Hermite interpolation (open flat-extended or periodic); throws on empty, mismatched, non-increasing, or non-finite/`NaN` knots, values or period. Holds no constant above 3.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10` plus `NaN` knot refusal.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.layoutSurfacePatches

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `layoutSurfacePatches` holds 11 declarations (376 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:513 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `layoutSurfacePatches` holds 11 declarations (376 lines) and was not read in full. 0 of 11 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/surface-rig/layoutSurfacePatches.ts:108). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `layoutSurfacePatches` (src/geometry/sweep/AutoMovieGeometrySweep.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/sweep/AutoMovieGeometrySweep.ts:513 and name it here.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.layoutSurfaceTransition

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `layoutSurfaceTransition` holds 5 declarations (154 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:534 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `layoutSurfaceTransition` holds 5 declarations (154 lines) and was not read in full. 0 of 5 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0.5` (src/internal/surface-rig/layoutSurfaceTransition.ts:50), `4` (src/internal/surface-rig/layoutSurfaceTransition.ts:84), `1.5` (src/internal/surface-rig/layoutSurfaceTransition.ts:95). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `layoutSurfaceTransition` (src/geometry/sweep/AutoMovieGeometrySweep.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/sweep/AutoMovieGeometrySweep.ts:534 and name it here.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.loadSweepSpine

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`loadSweepSpine`, `transportSweepSpine`, `refuseGeometry`, `missGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`loadSweepSpine`, `transportSweepSpine`) was read in full. Method: populates a `transportSweepSpine` buffer (`@reference` Yuksel et al. 2011 centripetal Catmull-Rom + Wang et al. 2008 double-reflection frames; `12`-float segments, `9`-float frame table) and runs `updateChecked()`, returning warnings for zero end tangents or structured refusals for `< 2` or coincident points.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.locateSurfaceCoordinate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `locateSurfaceCoordinate` holds 48 declarations (612 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:573 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `locateSurfaceCoordinate` holds 48 declarations (612 lines) and was not read in full. 2 of 48 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/mesh-sweep/readSurfaceFaceCoordinates.ts:15), `450` (src/internal/surface-rig/SURFACE_CHART_NORMALIZE_BELOW.ts:8), `0.5` (src/internal/surface-rig/invertBilinearFace.ts:39), `1e-9` (src/internal/surface-rig/SURFACE_FACE_SLACK.ts:2) (61 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `locateSurfaceCoordinate` (src/geometry/sweep/AutoMovieGeometrySweep.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/sweep/AutoMovieGeometrySweep.ts:573 and name it here.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.locateSurfaceVertices

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `locateSurfaceVertices` holds 4 declarations (124 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:586 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `locateSurfaceVertices` holds 4 declarations (124 lines) and was not read in full. 0 of 4 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/mesh-sweep/readSurfaceFaceCoordinates.ts:15). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `locateSurfaceVertices` (src/geometry/sweep/AutoMovieGeometrySweep.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/sweep/AutoMovieGeometrySweep.ts:586 and name it here.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.locateSweepPoint

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`locateSweepPoint`, `bracketedBisection`, `bracketedMinimum`, `nestedCoordinateRounding`, `atan2Binary64`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`locateSweepPoint`, `bracketedBisection`, `bracketedMinimum`, `atan2Binary64`, `hypotBinary64`) was read in full. Method: samples section-plane signed distances at spacing `<= separation`, isolates crossings via `bracketedBisection` and near-tangencies via Brent's `bracketedMinimum`, returning `(u, v, offset)` of the closest surface point; throws for parameter correspondence or nonpositive/`NaN` separation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10` plus `NaN` separation refusal.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.mapSurfaceTier

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `mapSurfaceTier` holds 50 declarations (664 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:631 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `mapSurfaceTier` holds 50 declarations (664 lines) and was not read in full. 2 of 50 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/mesh-sweep/readSurfaceFaceCoordinates.ts:15), `450` (src/internal/surface-rig/SURFACE_CHART_NORMALIZE_BELOW.ts:8), `0.5` (src/internal/surface-rig/invertBilinearFace.ts:39), `1e-9` (src/internal/surface-rig/SURFACE_FACE_SLACK.ts:2) (61 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `mapSurfaceTier` (src/geometry/sweep/AutoMovieGeometrySweep.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/sweep/AutoMovieGeometrySweep.ts:631 and name it here.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.measureSweepVolume

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`measureSweepVolume`, `prepareSweepVolumeGrid`, `momentSweepSections`, `measureSweepVolumeChanges`, `readSweepVolumeScales`, `sumSweepVolume`, `roundingBound`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`measureSweepVolume`, `prepareSweepVolumeGrid`, `momentSweepSections`) was read in full. Method: adaptive grid-doubling sweep volume quadrature (`@reference` Hyun et al. 2005 section 3.1 + section first moments) starting at `4` directions per quarter turn until halving difference `<= max(deviation * |V|, roundingBound)`; throws `RangeError` for nonpositive or non-finite/`NaN` deviation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10` plus `Infinity` deviation `RangeError` refusal.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.meshSweep

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`meshSweep`, `prepareMeshSweep`, `compileSweepResult`, `loadSweepSpine`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`meshSweep`, `prepareMeshSweep`, `compileSweepResult`) was read in full. Method: evaluates a compiled sweep into ring vertices, flat/smooth normals, metric UVs and optional end caps, returning structured `IAutoMovieResult` findings for invalid spine, stations, guides, features, scale or rows.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.momentSweepSections

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`momentSweepSections`, `AutoMovieGeometryMath.{cos,sin}`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`momentSweepSections`, `AutoMovieGeometryMath.{cos,sin}`) was read in full. Method: midpoint (`0.5`) Green's-theorem polygon area (`1/2`) and first moments (`1/6`, subtracting inner holes) for parameter correspondence, or polar sector integration (`r^2/2`, `r^3/3` via `cosBinary64`/`sinBinary64`) for direction correspondence. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.orientSweep

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`orientSweep`, `quaternionRowFromBasis`, `conjugateQuaternionRow`, `multiplyQuaternionRows`, `normalizeQuaternionRow`, `searchSorted`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`orientSweep`, `quaternion-rows/*`, `searchSorted`) was read in full. Method: Hyun et al. (2005) quaternion station rotation offsets (`4`-float quaternions, `12`-float frames, `24`-float scratch) blended via hemisphere-aligned nlerp between knots and held beyond end knots over transported or fixed start frames.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.parameterizeSweepSection

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`parameterizeSweepSection`, `prepareSketchSection`, `periodicBSplineWeights`, `cosBinary64`, `sinBinary64`, `powBinary64`, `positiveModulo`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`parameterizeSweepSection`, `prepareSketchSection`, `periodicBSplineWeights`) was read in full. Method: wrapped `[0, 1)` parameterization of sketch (`@reference` Piegl & Tiller 1997), superellipse (`4` quadrants, exponents in `[1, 20]`), polygon (`>= 3` pts), uniform periodic cubic B-spline (`>= 3` pts) and cubic Bezier (`3k` pts); throws on invalid/`NaN` half-axes, exponents or counts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10` plus `NaN` superellipse refusal.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.pathSweepTransport

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`pathSweepTransport`, `pathSweepTransport`, `vector`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `pathSweepTransport` (src/geometry/sweep/AutoMovieGeometrySweep.ts:749) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`pathSweepTransport`, `pathSweepTransport`, `vector`) was read in full. Method: the stated admission or reading rule over the caller's records. Its numerals above 3 are those of that definition: `12` (src/internal/mesh-sweep/pathSweepTransport.ts:13), `6` (src/internal/mesh-sweep/pathSweepTransport.ts:36), `9` (src/internal/mesh-sweep/pathSweepTransport.ts:37).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.planSurfaceRigPatches

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `planSurfaceRigPatches` holds 35 declarations (1269 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:171 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `planSurfaceRigPatches` holds 35 declarations (1269 lines) and was not read in full. 2 of 35 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/surface-rig/planSurfaceRigPatches.ts:202), `0.5` (src/internal/surface-rig/layoutSurfaceTransition.ts:50), `1.5` (src/internal/surface-rig/layoutSurfaceTransition.ts:95), `17` (src/internal/surface-rig/rigSurfaceCoons.ts:36) (18 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `planSurfaceRigPatches` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:171 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.poseSurfaceNetwork

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `poseSurfaceNetwork` holds 263 declarations (5921 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:774 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `poseSurfaceNetwork` holds 263 declarations (5921 lines) and was not read in full. 20 of 263 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/mesh-sweep/compileSweepResult.ts:332), `12` (src/internal/mesh-sweep/compileSweepResult.ts:335), `6` (src/internal/mesh-sweep/compileSweepResult.ts:348), `9` (src/internal/mesh-sweep/compileSweepResult.ts:349) (225 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `poseSurfaceNetwork` (src/geometry/sweep/AutoMovieGeometrySweep.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/sweep/AutoMovieGeometrySweep.ts:774 and name it here.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.poseSweep

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`poseSweep`, `poseBoundSweep`, `compileSweepResult`, `settleVolumeFromUnitTrial`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`poseSweep`, `poseBoundSweep`, `compileSweepResult`) was read in full. Method: Hyun et al. (2005) bone-driven sweep deformation with optional volume-preserving joint scaling (`settleVolumeFromUnitTrial`), returning structured findings alongside the nearest posed sweep on volume or binding misses and throwing on missing bones.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10` with volume preservation enabled.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.prepareSurfaceConstruction

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepareSurfaceConstruction` holds 4 declarations (177 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:191 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareSurfaceConstruction` holds 4 declarations (177 lines) and was not read in full. 0 of 4 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `12` (src/internal/surface-rig/prepareSurfaceConstruction.ts:74). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `prepareSurfaceConstruction` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:191 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.preserveSweepVolume

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`preserveSweepVolume`, `prepareSweepVolumeGrid`, `prepareJointScale`, `settleVolumeFromUnitTrial`, `writeSweepVolumeChanges`, `sumSweepVolume`, `writeMonotoneSlopes`, `evaluateMonotoneCubic`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`preserveSweepVolume`, `prepareSweepVolumeGrid`, `settleVolumeFromUnitTrial`) was read in full. Method: settles posed joint scales via Hyun et al. (2005) section 4.4 secant/bracketed root search on the rest volume grid (`12`-float frames, `24`-stride changes), writing `at(u) * girth` in place and throwing on nonpositive/non-finite/`NaN` scales.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.reachSurfaceCell

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`reachSurfaceCell`, `reachSurfaceCell`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `reachSurfaceCell` (src/geometry/sweep/AutoMovieGeometrySweep.ts:234) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`reachSurfaceCell`, `reachSurfaceCell`) was read in full. Method: the stated admission or reading rule over the caller's records. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `reachSurfaceCell` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/surface-rig/reachSurfaceCell.test.ts). Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:234 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.registerSurfaceVertices

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `registerSurfaceVertices` holds 9 declarations (205 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:819 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `registerSurfaceVertices` holds 9 declarations (205 lines) and was not read in full. 0 of 9 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/surface-rig/registerSurfaceVertices.ts:56). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `registerSurfaceVertices` (src/geometry/sweep/AutoMovieGeometrySweep.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/sweep/AutoMovieGeometrySweep.ts:819 and name it here.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.rigSurfaceBridge

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `rigSurfaceBridge` holds 16 declarations (420 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:847 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `rigSurfaceBridge` holds 16 declarations (420 lines) and was not read in full. 2 of 16 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/surface-rig/rigSurfaceBridge.ts:21), `15` (src/internal/surface-rig/rigSurfaceBridge.ts:25), `6` (src/internal/surface-rig/rigSurfaceBridge.ts:79), `5` (src/internal/surface-rig/rigSurfaceBridge.ts:82) (15 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `rigSurfaceBridge` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:847 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.rigSurfaceCoons

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `rigSurfaceCoons` holds 2 declarations (64 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:864 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `rigSurfaceCoons` holds 2 declarations (64 lines) and was not read in full. 1 of 2 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `17` (src/internal/surface-rig/rigSurfaceCoons.ts:36). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `rigSurfaceCoons` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/surface-rig/rigSurfaceCoons.test.ts). Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:864 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.rigSurfaceCurve

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `rigSurfaceCurve` holds 44 declarations (1173 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:888 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `rigSurfaceCurve` holds 44 declarations (1173 lines) and was not read in full. 3 of 44 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `9` (src/internal/surface-rig/rigSurfaceCurve.ts:34), `6` (src/internal/surface-rig/rigSurfaceCurve.ts:51), `0.5` (src/internal/surface-rig/rigSurfaceCurve.ts:100), `12` (src/internal/mesh-sweep/transportSweepSpine.ts:41) (18 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `rigSurfaceCurve` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:888 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.rigSurfaceNetwork

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `rigSurfaceNetwork` holds 412 declarations (12288 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:932 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `rigSurfaceNetwork` holds 412 declarations (12288 lines) and was not read in full. 29 of 412 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `10` (src/internal/surface-rig/rigSurfaceNetwork.ts:134), `4` (src/internal/mesh-sweep/bufferBones.ts:28), `12` (src/internal/mesh-sweep/rigSweep.ts:121), `6` (src/internal/mesh-sweep/rigSweep.ts:209) (230 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `rigSurfaceNetwork` (src/geometry/sweep/AutoMovieGeometrySweep.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/sweep/AutoMovieGeometrySweep.ts:932 and name it here.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.rigSweep

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`rigSweep`, `compileSweep`, `orientSweep`, `sampleParameterSweep`, `preserveSweepVolume`, `transportSweepSpine`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`rigSweep`, `compileSweep`, `orientSweep`, `sampleParameterSweep`, `preserveSweepVolume`) was read in full. Method: deduplicates frame (`12`-float) and scale slots prior to sealing, binds Cartesian or radial tent-averaged writers and optional volume preservation, throwing on invalid binding, negative probe reaches, or post-seal registration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts covering registration, sealing, posing and post-seal refusal.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.sampleParameterSweep

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`sampleParameterSweep`, `sweepTentWeights`, `averageParameterSweepPoints`, `overflowsBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`sampleParameterSweep`, `sweepTentWeights`, `averageParameterSweepPoints`) was read in full. Method: precomputes axial/loop tent-weighted unscaled coordinates and maps scaled means through the `12`-float posed frame (`offsets 0..8`) into `out`, throwing without mutating `out` on nonpositive, `NaN`, underflowing or overflowing scales.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.sampleSketchSection

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`sampleSketchSection`, `prepareSketchSection`, `GAUSS_LEGENDRE_FIVE`, `weldDistance`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`sampleSketchSection`, `prepareSketchSection`) was read in full. Method: exact line, rational-quadratic conic and cubic Bezier evaluation with `5`-point Gauss-Legendre arc-length table (`@reference` Piegl & Tiller 1997 Ch. 1.4, `1e-12` Manifold closure weld); throws on open loops, nonpositive weights, degenerate segments or nonfinite parameter.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.sampleSurfaceNetwork

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `sampleSurfaceNetwork` holds 413 declarations (12273 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:278 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `sampleSurfaceNetwork` holds 413 declarations (12273 lines) and was not read in full. 29 of 413 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `10` (src/internal/surface-rig/rigSurfaceNetwork.ts:134), `4` (src/internal/mesh-sweep/bufferBones.ts:28), `12` (src/internal/mesh-sweep/rigSweep.ts:121), `6` (src/internal/mesh-sweep/rigSweep.ts:209) (230 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `sampleSurfaceNetwork` (src/geometry/sweep/AutoMovieGeometrySweep.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/sweep/AutoMovieGeometrySweep.ts:278 and name it here.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.sampleSweepSection

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`sampleSweepSection`, `parameterizeSweepSection`, `interpolateMonotone`, `bracketedBisection`, `atan2Binary64`, `cosBinary64`, `sinBinary64`, `hypotBinary64`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`sampleSweepSection`, `parameterizeSweepSection`, `bracketedBisection`) was read in full. Method: evaluates polar radii at `count >= 3` even angles via monotone interpolation (radial), closed-form `|x/a|^n + |y/b|^n = 1` (centred superellipse) or unwrapped star-shaped angle bracketing + bisection; throws on invalid/`NaN` count, nonpositive radii, or non-star-shaped/clockwise curves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10` plus `NaN` count refusal.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.settleSweepVolume

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`settleSweepVolume`, `settleVolumeFromUnitTrial`, `bracketedRootSearch`, `missSweepVolume`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`settleSweepVolume`, `settleVolumeFromUnitTrial`, `bracketedRootSearch`) was read in full. Method: Hyun et al. (2005) section 4.4 secant update while error halves, falling back to factor doubling/halving and Illinois `bracketedRootSearch` (`4 * eps * low`, cap `1024` evaluations); returns structured `missSweepVolume` beside the nearest factor if unreachable.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10` recovering exact `sqrt(2)` scale factor.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.solveSubdivisionLimit

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`solveSubdivisionLimit`, `SOLVE_SUBDIVISION_LIMIT_TOLERANCE`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`solveSubdivisionLimit`, `SOLVE_SUBDIVISION_LIMIT_TOLERANCE`, `hypotBinary64`) was read in full. Method: diagonally preconditioned BiCGSTAB (`@reference` van der Vorst 1992, SIAM J. Sci. Stat. Comput. 13(2)) per coordinate to extent-scaled `SOLVE_SUBDIVISION_LIMIT_TOLERANCE = 1e-10`, returning `0` when all targets are pinned or keeping nearest controls if unreachable.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scaled cubes (`0.1`, `1`, `10`).

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.stencilSubdivisionLimit

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`stencilSubdivisionLimit`, `identitySubdivisionStencils`, `admitSubdivisionCage`, `limitSubdivisionTopologyRows`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`stencilSubdivisionLimit`, `admitSubdivisionCage`, `limitSubdivisionTopologyRows`) was read in full. Method: builds Halstead, Kass & DeRose (1993) Catmull-Clark interior/boundary/crease limit stencil rows over `4`-corner consistently wound manifold quads; throws on non-quad faces, out-of-range indices, isolated vertices or invalid boundary valence.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts on scaled cubes (`0.1`, `1`, `10`) plus non-quad face refusal.

- satisfied: true

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.transportSweepSpine

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`transportSweepSpine`, `cubicHermiteBasis`, `weldDistance`, `locateSpan`, `hypotBinary64`, `refuseGeometry`, `missGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`transportSweepSpine`, `cubicHermiteBasis`, `weldDistance`) was read in full. Method: Yuksel, Schaefer & Keyser (2011) centripetal Catmull-Rom spine (`12`-float segments) with optional Wang et al. (2008) double-reflection RMF `9`-float frame table (`REVERSAL_ROUNDING = 1e-12`, `LEAST_NORMAL_ANGLE = 1e-9`); throws when `count` is not a safe integer `>= 2` or all points coincide.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/sweep/AutoMovieGeometrySweep.test.ts across scales `0.1`, `1`, `10` plus `NaN` count refusal.

- satisfied: true
