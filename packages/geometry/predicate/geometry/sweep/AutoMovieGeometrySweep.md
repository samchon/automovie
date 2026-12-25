# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.bufferBones

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `bufferBones` holds 18 declarations (357 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:334 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `bufferBones` holds 18 declarations (357 lines) and was not read in full. 1 of 18 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/mesh-sweep/bufferBones.ts:28), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6) (7 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `bufferBones` (src/geometry/sweep/AutoMovieGeometrySweep.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/sweep/AutoMovieGeometrySweep.ts:334 and name it here.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.checkSweepFeature

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`checkSweepFeature`, `checkSweepFeature`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `checkSweepFeature` (src/geometry/sweep/AutoMovieGeometrySweep.ts:116) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`checkSweepFeature`, `checkSweepFeature`) was read in full. Method: the stated admission or reading rule over the caller's records. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `checkSweepFeature` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/mesh-sweep/checkSweepFeature.test.ts). Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:116 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.compileSweep

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `compileSweep` holds 216 declarations (4377 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:360 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `compileSweep` holds 216 declarations (4377 lines) and was not read in full. 17 of 216 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/mesh-sweep/compileSweepResult.ts:332), `12` (src/internal/mesh-sweep/compileSweepResult.ts:335), `6` (src/internal/mesh-sweep/compileSweepResult.ts:348), `9` (src/internal/mesh-sweep/compileSweepResult.ts:349) (223 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `compileSweep` (src/geometry/sweep/AutoMovieGeometrySweep.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/sweep/AutoMovieGeometrySweep.ts:360 and name it here.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.compileSweepFeature

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `compileSweepFeature` holds 65 declarations (1007 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:379 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `compileSweepFeature` holds 65 declarations (1007 lines) and was not read in full. 7 of 65 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/mesh-sweep/prepareSweepFeature.ts:79), `6` (src/internal/interpolation/interpolation/cubicHermiteBasis.ts:19), `12` (src/internal/interpolation/interpolation/cubicHermiteBasis.ts:24), `16` (src/internal/mesh-sweep/COMPILE_SWEEP_FEATURE_DENSITY.ts:2) (65 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `compileSweepFeature` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:379 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.compileSweepGuide

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `compileSweepGuide` holds 12 declarations (273 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:133 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `compileSweepGuide` holds 12 declarations (273 lines) and was not read in full. 3 of 12 declarations carry a citation-like comment. No numeral above 3 was found. The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `compileSweepGuide` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/mesh-sweep/compileSweepGuide.test.ts). Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:133 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.compileSweepProfile

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `compileSweepProfile` holds 11 declarations (263 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:152 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `compileSweepProfile` holds 11 declarations (263 lines) and was not read in full. 3 of 11 declarations carry a citation-like comment. No numeral above 3 was found. The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `compileSweepProfile` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/mesh-sweep/compileSweepProfile.test.ts). Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:152 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.fitSubdivisionLimit

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `fitSubdivisionLimit` holds 88 declarations (2153 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:408 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `fitSubdivisionLimit` holds 88 declarations (2153 lines) and was not read in full. 15 of 88 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/subdivision-limit/stencilSubdivisionLimit.ts:24), `6` (src/internal/subdivision-limit/limitSubdivisionTopologyRows.ts:63), `5` (src/internal/subdivision-limit/limitSubdivisionTopologyRows.ts:68), `10` (src/internal/subdivision-refinement/admitSubdivisionCage.ts:78) (130 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `fitSubdivisionLimit` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/subdivision-limit/fitSubdivisionLimit.test.ts, src/internal/subdivision-limit/fitSubdivisionLimitPlaced.test.ts). Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:408 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.frameSweepSpine

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `frameSweepSpine` holds 41 declarations (1077 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:426 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `frameSweepSpine` holds 41 declarations (1077 lines) and was not read in full. 4 of 41 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `12` (src/internal/mesh-sweep/pathSweepTransport.ts:13), `6` (src/internal/mesh-sweep/pathSweepTransport.ts:36), `9` (src/internal/mesh-sweep/pathSweepTransport.ts:37), `4` (src/internal/mesh-sweep/transportSweepSpine.ts:179) (17 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `frameSweepSpine` (src/geometry/sweep/AutoMovieGeometrySweep.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/sweep/AutoMovieGeometrySweep.ts:426 and name it here.

- satisfied: false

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

Unproven. The call closure of `integrateSweepVolume` holds 5 declarations (87 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:475 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `integrateSweepVolume` holds 5 declarations (87 lines) and was not read in full. 0 of 5 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `24` (src/internal/sweep-volume/writeSweepVolumeChanges.ts:9), `12` (src/internal/sweep-volume/writeSweepVolumeChanges.ts:10), `6` (src/internal/sweep-volume/writeSweepVolumeChanges.ts:14), `9` (src/internal/sweep-volume/readSweepFrameChange.ts:14) (6 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `integrateSweepVolume` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/sweep-volume/integrateSweepVolume.test.ts). Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:475 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.interpolateMonotone

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `interpolateMonotone` holds 10 declarations (242 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:500 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `interpolateMonotone` holds 10 declarations (242 lines) and was not read in full. 4 of 10 declarations carry a citation-like comment. No numeral above 3 was found. The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `interpolateMonotone` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/mesh-sweep/interpolateMonotone.test.ts). Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:500 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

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

Unproven. The call closure of `loadSweepSpine` holds 38 declarations (1023 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:559 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `loadSweepSpine` holds 38 declarations (1023 lines) and was not read in full. 3 of 38 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `12` (src/internal/mesh-sweep/transportSweepSpine.ts:41), `9` (src/internal/mesh-sweep/transportSweepSpine.ts:44), `6` (src/internal/mesh-sweep/transportSweepSpine.ts:123), `4` (src/internal/mesh-sweep/transportSweepSpine.ts:179) (17 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `loadSweepSpine` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/mesh-sweep/loadSweepSpine.test.ts). Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:559 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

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

Unproven. The call closure of `locateSweepPoint` holds 37 declarations (551 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:611 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `locateSweepPoint` holds 37 declarations (551 lines) and was not read in full. 6 of 37 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0.5` (src/internal/numeric-search/bracketedSearch/bracketedMinimum.ts:40), `4` (src/internal/binary64/binary64Operations/atan2Binary64.ts:46), `20` (src/internal/binary64/binary64Operations/atan2Binary64.ts:50), `60` (src/internal/binary64/binary64Operations/atan2Binary64.ts:52) (38 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `locateSweepPoint` (src/geometry/sweep/AutoMovieGeometrySweep.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/sweep/AutoMovieGeometrySweep.ts:611 and name it here.

- satisfied: false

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

Unproven. The call closure of `measureSweepVolume` holds 50 declarations (717 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:650 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `measureSweepVolume` holds 50 declarations (717 lines) and was not read in full. 10 of 50 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/sweep-volume/prepareSweepVolumeGrid.ts:25), `0.5` (src/internal/sweep-volume/momentSweepSections.ts:28), `6` (src/internal/sweep-volume/momentSweepSections.ts:50), `12` (src/internal/sweep-volume/measureSweepVolumeChanges.ts:15) (126 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `measureSweepVolume` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/sweep-volume/measureSweepVolume.test.ts). Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:650 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.meshSweep

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `meshSweep` holds 316 declarations (7429 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:677 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `meshSweep` holds 316 declarations (7429 lines) and was not read in full. 37 of 316 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/mesh-sweep/compileSweepResult.ts:332), `12` (src/internal/mesh-sweep/compileSweepResult.ts:335), `6` (src/internal/mesh-sweep/compileSweepResult.ts:348), `9` (src/internal/mesh-sweep/compileSweepResult.ts:349) (243 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `meshSweep` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/mesh-sweep/meshSweep.test.ts). Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:677 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.momentSweepSections

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `momentSweepSections` holds 41 declarations (532 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:695 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `momentSweepSections` holds 41 declarations (532 lines) and was not read in full. 8 of 41 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0.5` (src/internal/sweep-volume/momentSweepSections.ts:28), `6` (src/internal/sweep-volume/momentSweepSections.ts:50), `0x3fe921fb` (src/internal/binary64/binary64Operations/reduceAngle.ts:36), `0x413921fb` (src/internal/binary64/binary64Operations/reduceAngle.ts:42) (121 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `momentSweepSections` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/sweep-volume/momentSweepSections.test.ts). Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:695 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.orientSweep

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `orientSweep` holds 20 declarations (465 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:714 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `orientSweep` holds 20 declarations (465 lines) and was not read in full. 3 of 20 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/mesh-sweep/orientSweep.ts:15), `12` (src/internal/mesh-sweep/orientSweep.ts:19), `24` (src/internal/mesh-sweep/orientSweep.ts:20), `6` (src/internal/mesh-sweep/orientSweep.ts:41) (19 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `orientSweep` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/mesh-sweep/orientSweep.test.ts). Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:714 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.parameterizeSweepSection

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `parameterizeSweepSection` holds 91 declarations (1271 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:734 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `parameterizeSweepSection` holds 91 declarations (1271 lines) and was not read in full. 12 of 91 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `20` (src/internal/mesh-sweep/parameterizeSweepSection.ts:44), `4` (src/internal/mesh-sweep/parameterizeSweepSection.ts:51), `10` (src/internal/mesh-sweep/prepareSketchSection.ts:52), `0x7fffffff` (src/internal/binary64/binary64Operations/powBinary64.ts:79) (184 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `parameterizeSweepSection` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/mesh-sweep/parameterizeSweepSection.test.ts, src/internal/mesh-sweep/sampleSketchSection.test.ts). Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:734 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.pathSweepTransport

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`pathSweepTransport`, `pathSweepTransport`, `vector`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `pathSweepTransport` (src/geometry/sweep/AutoMovieGeometrySweep.ts:749) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`pathSweepTransport`, `pathSweepTransport`, `vector`) was read in full. Method: the stated admission or reading rule over the caller's records. Its numerals above 3 are those of that definition: `12` (src/internal/mesh-sweep/pathSweepTransport.ts:13), `6` (src/internal/mesh-sweep/pathSweepTransport.ts:36), `9` (src/internal/mesh-sweep/pathSweepTransport.ts:37).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `pathSweepTransport` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/mesh-sweep/pathSweepTransport.test.ts). Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:749 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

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

Unproven. The call closure of `poseSweep` holds 262 declarations (5786 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:803 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `poseSweep` holds 262 declarations (5786 lines) and was not read in full. 21 of 262 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/mesh-sweep/compileSweepResult.ts:332), `12` (src/internal/mesh-sweep/compileSweepResult.ts:335), `6` (src/internal/mesh-sweep/compileSweepResult.ts:348), `9` (src/internal/mesh-sweep/compileSweepResult.ts:349) (225 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `poseSweep` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:803 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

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

Unproven. The call closure of `preserveSweepVolume` holds 72 declarations (1356 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:218 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `preserveSweepVolume` holds 72 declarations (1356 lines) and was not read in full. 12 of 72 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `12` (src/internal/sweep-volume/preserveSweepVolume.ts:37), `4` (src/internal/sweep-volume/prepareSweepVolumeGrid.ts:25), `0.5` (src/internal/sweep-volume/readSweepVolumeScales.ts:7), `24` (src/internal/sweep-volume/writeSweepVolumeChanges.ts:9) (128 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `preserveSweepVolume` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/sweep-volume/preserveSweepVolume.test.ts). Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:218 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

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

Unproven. The call closure of `rigSweep` holds 263 declarations (6152 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:961 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `rigSweep` holds 263 declarations (6152 lines) and was not read in full. 19 of 263 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `12` (src/internal/mesh-sweep/rigSweep.ts:121), `6` (src/internal/mesh-sweep/rigSweep.ts:209), `4` (src/internal/mesh-sweep/rigSweep.ts:255), `5` (src/internal/mesh-sweep/rigSweep.ts:260) (224 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `rigSweep` (src/geometry/sweep/AutoMovieGeometrySweep.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/sweep/AutoMovieGeometrySweep.ts:961 and name it here.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.sampleParameterSweep

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `sampleParameterSweep` holds 5 declarations (164 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:257 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `sampleParameterSweep` holds 5 declarations (164 lines) and was not read in full. 0 of 5 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/mesh-sweep/sampleParameterSweep.ts:69), `4` (src/internal/mesh-sweep/sampleParameterSweep.ts:72), `7` (src/internal/mesh-sweep/sampleParameterSweep.ts:72), `5` (src/internal/mesh-sweep/sampleParameterSweep.ts:75) (6 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `sampleParameterSweep` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/mesh-sweep/sampleParameterSweep.test.ts). Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:257 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.sampleSketchSection

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `sampleSketchSection` holds 17 declarations (386 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:318 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `sampleSketchSection` holds 17 declarations (386 lines) and was not read in full. 4 of 17 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `10` (src/internal/mesh-sweep/prepareSketchSection.ts:52), `1e-12` (src/internal/mesh-topology/weldDistance.ts:15), `0.5` (src/internal/surface-rig/GAUSS_LEGENDRE_FIVE.ts:3), `0.453089922969332` (src/internal/surface-rig/GAUSS_LEGENDRE_FIVE.ts:3) (16 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `sampleSketchSection` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/mesh-sweep/sampleSketchSection.test.ts). Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:318 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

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

Unproven. The call closure of `sampleSweepSection` holds 123 declarations (1795 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:298 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `sampleSweepSection` holds 123 declarations (1795 lines) and was not read in full. 16 of 123 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/mesh-sweep/sampleSweepSection.ts:71), `0.5` (src/internal/mesh-sweep/sampleSweepSection.ts:128), `20` (src/internal/mesh-sweep/parameterizeSweepSection.ts:44), `0x7fffffff` (src/internal/binary64/binary64Operations/powBinary64.ts:79) (213 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `sampleSweepSection` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/mesh-sweep/sampleSketchSection.test.ts, src/internal/mesh-sweep/sampleSweepSection.test.ts). Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:298 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.settleSweepVolume

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `settleSweepVolume` holds 13 declarations (397 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:979 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `settleSweepVolume` holds 13 declarations (397 lines) and was not read in full. 1 of 13 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/sweep-volume/settleVolumeFromUnitTrial.ts:72), `1024` (src/internal/sweep-volume/settleVolumeFromUnitTrial.ts:73), `64` (src/internal/numeric-search/bracketedSearch/bracketedRootSearch.ts:18). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `settleSweepVolume` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/sweep-volume/settleSweepVolume.test.ts). Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:979 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.solveSubdivisionLimit

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `solveSubdivisionLimit` holds 15 declarations (352 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:1004 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `solveSubdivisionLimit` holds 15 declarations (352 lines) and was not read in full. 2 of 15 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-10` (src/internal/subdivision-limit/SOLVE_SUBDIVISION_LIMIT_TOLERANCE.ts:2), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6) (8 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `solveSubdivisionLimit` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/subdivision-limit/solveSubdivisionLimit.test.ts). Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:1004 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.stencilSubdivisionLimit

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `stencilSubdivisionLimit` holds 75 declarations (1803 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:1025 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `stencilSubdivisionLimit` holds 75 declarations (1803 lines) and was not read in full. 13 of 75 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/subdivision-limit/stencilSubdivisionLimit.ts:24), `6` (src/internal/subdivision-limit/limitSubdivisionTopologyRows.ts:63), `5` (src/internal/subdivision-limit/limitSubdivisionTopologyRows.ts:68), `10` (src/internal/subdivision-refinement/admitSubdivisionCage.ts:78) (126 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `stencilSubdivisionLimit` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/subdivision-limit/stencilSubdivisionLimit.test.ts). Repair: add a test of src/geometry/sweep/AutoMovieGeometrySweep.ts:1025 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/sweep/AutoMovieGeometrySweep.ts#AutoMovieGeometrySweep.transportSweepSpine

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `transportSweepSpine` holds 36 declarations (956 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/sweep/AutoMovieGeometrySweep.ts:1046 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `transportSweepSpine` holds 36 declarations (956 lines) and was not read in full. 4 of 36 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `12` (src/internal/mesh-sweep/transportSweepSpine.ts:41), `9` (src/internal/mesh-sweep/transportSweepSpine.ts:44), `6` (src/internal/mesh-sweep/transportSweepSpine.ts:123), `4` (src/internal/mesh-sweep/transportSweepSpine.ts:179) (17 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `transportSweepSpine` (src/geometry/sweep/AutoMovieGeometrySweep.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/sweep/AutoMovieGeometrySweep.ts:1046 and name it here.

- satisfied: false
