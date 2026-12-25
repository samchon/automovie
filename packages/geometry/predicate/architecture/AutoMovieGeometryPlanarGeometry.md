# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.outlineCentroid

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `outlineCentroid` holds 15 declarations (217 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/architecture/AutoMovieGeometryPlanarGeometry.ts:28 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `outlineCentroid` holds 15 declarations (217 lines) and was not read in full. 2 of 15 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `4` (src/internal/binary64/binary64Operations/powerOfTwo.ts:9) (8 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `outlineCentroid` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/planar-outline/outlineCentroid.test.ts). Repair: add a test of src/architecture/AutoMovieGeometryPlanarGeometry.ts:28 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.outlineHull

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `outlineHull` holds 13 declarations (192 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/architecture/AutoMovieGeometryPlanarGeometry.ts:47 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `outlineHull` holds 13 declarations (192 lines) and was not read in full. 1 of 13 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `4` (src/internal/binary64/binary64Operations/powerOfTwo.ts:9) (7 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `outlineHull` (src/architecture/AutoMovieGeometryPlanarGeometry.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/architecture/AutoMovieGeometryPlanarGeometry.ts:47 and name it here.

- satisfied: false

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.placeInRing

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `placeInRing` holds 34 declarations (676 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/architecture/AutoMovieGeometryPlanarGeometry.ts:101 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `placeInRing` holds 34 declarations (676 lines) and was not read in full. 11 of 34 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `8` (src/internal/solid-chart-mesh/orientSolidChart.ts:40), `5` (src/internal/solid-chart-mesh/orientSolidChart.ts:74), `4` (src/internal/solid-chart-mesh/orientSolidChart.ts:75), `1e-135` (src/internal/solid-chart-mesh/orientSolidChart.ts:81) (18 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `placeInRing` (src/architecture/AutoMovieGeometryPlanarGeometry.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/architecture/AutoMovieGeometryPlanarGeometry.ts:101 and name it here.

- satisfied: false

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.planarRounding

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `planarRounding` holds 5 declarations (79 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/architecture/AutoMovieGeometryPlanarGeometry.ts:62 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `planarRounding` holds 5 declarations (79 lines) and was not read in full. 1 of 5 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `64` (src/internal/scalar-arithmetic/NESTED_COORDINATE_OPERATIONS.ts:10). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `planarRounding` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/planar-outline/planarSide.test.ts, src/internal/planar-outline/segmentsMeet.test.ts). Repair: add a test of src/architecture/AutoMovieGeometryPlanarGeometry.ts:62 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.planarSide

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `planarSide` holds 31 declarations (616 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/architecture/AutoMovieGeometryPlanarGeometry.ts:80 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `planarSide` holds 31 declarations (616 lines) and was not read in full. 11 of 31 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `8` (src/internal/solid-chart-mesh/orientSolidChart.ts:40), `5` (src/internal/solid-chart-mesh/orientSolidChart.ts:74), `4` (src/internal/solid-chart-mesh/orientSolidChart.ts:75), `1e-135` (src/internal/solid-chart-mesh/orientSolidChart.ts:81) (18 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `planarSide` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/planar-outline/planarSide.test.ts). Repair: add a test of src/architecture/AutoMovieGeometryPlanarGeometry.ts:80 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.pointOnSegment

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `pointOnSegment` holds 32 declarations (630 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/architecture/AutoMovieGeometryPlanarGeometry.ts:119 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `pointOnSegment` holds 32 declarations (630 lines) and was not read in full. 11 of 32 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `8` (src/internal/solid-chart-mesh/orientSolidChart.ts:40), `5` (src/internal/solid-chart-mesh/orientSolidChart.ts:74), `4` (src/internal/solid-chart-mesh/orientSolidChart.ts:75), `1e-135` (src/internal/solid-chart-mesh/orientSolidChart.ts:81) (18 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `pointOnSegment` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/planar-outline/pointOnSegment.test.ts). Repair: add a test of src/architecture/AutoMovieGeometryPlanarGeometry.ts:119 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonBounds

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`polygonBounds`, `polygonBounds`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `polygonBounds` (src/architecture/AutoMovieGeometryPlanarGeometry.ts:136) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`polygonBounds`, `polygonBounds`) was read in full. Method: componentwise extrema, the definition of an axis-aligned bounding box. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `polygonBounds` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/architecture/AutoMovieGeometryPlanarGeometry.ts:136 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonInside

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `polygonInside` holds 41 declarations (829 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/architecture/AutoMovieGeometryPlanarGeometry.ts:152 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `polygonInside` holds 41 declarations (829 lines) and was not read in full. 12 of 41 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `64` (src/internal/scalar-arithmetic/NESTED_COORDINATE_OPERATIONS.ts:10), `8` (src/internal/solid-chart-mesh/orientSolidChart.ts:40), `5` (src/internal/solid-chart-mesh/orientSolidChart.ts:74), `4` (src/internal/solid-chart-mesh/orientSolidChart.ts:75) (18 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `polygonInside` (src/architecture/AutoMovieGeometryPlanarGeometry.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/architecture/AutoMovieGeometryPlanarGeometry.ts:152 and name it here.

- satisfied: false

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonIsSimple

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `polygonIsSimple` holds 42 declarations (795 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/architecture/AutoMovieGeometryPlanarGeometry.ts:168 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `polygonIsSimple` holds 42 declarations (795 lines) and was not read in full. 12 of 42 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `64` (src/internal/scalar-arithmetic/NESTED_COORDINATE_OPERATIONS.ts:10), `8` (src/internal/solid-chart-mesh/orientSolidChart.ts:40), `5` (src/internal/solid-chart-mesh/orientSolidChart.ts:74), `4` (src/internal/solid-chart-mesh/orientSolidChart.ts:75) (18 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `polygonIsSimple` (src/architecture/AutoMovieGeometryPlanarGeometry.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/architecture/AutoMovieGeometryPlanarGeometry.ts:168 and name it here.

- satisfied: false

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonShortestEdge

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `polygonShortestEdge` holds 9 declarations (89 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/architecture/AutoMovieGeometryPlanarGeometry.ts:183 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `polygonShortestEdge` holds 9 declarations (89 lines) and was not read in full. 1 of 9 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `4` (src/internal/binary64/binary64Operations/powerOfTwo.ts:9) (7 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `polygonShortestEdge` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/planar-outline/polygonShortestEdge.test.ts). Repair: add a test of src/architecture/AutoMovieGeometryPlanarGeometry.ts:183 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonsOverlap

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `polygonsOverlap` holds 42 declarations (794 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/architecture/AutoMovieGeometryPlanarGeometry.ts:199 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `polygonsOverlap` holds 42 declarations (794 lines) and was not read in full. 12 of 42 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `8` (src/internal/solid-chart-mesh/orientSolidChart.ts:40), `5` (src/internal/solid-chart-mesh/orientSolidChart.ts:74), `4` (src/internal/solid-chart-mesh/orientSolidChart.ts:75), `64` (src/internal/scalar-arithmetic/NESTED_COORDINATE_OPERATIONS.ts:10) (18 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `polygonsOverlap` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/planar-outline/polygonsOverlap.test.ts). Repair: add a test of src/architecture/AutoMovieGeometryPlanarGeometry.ts:199 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.segmentsMeet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `segmentsMeet` holds 34 declarations (668 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/architecture/AutoMovieGeometryPlanarGeometry.ts:218 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `segmentsMeet` holds 34 declarations (668 lines) and was not read in full. 11 of 34 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `8` (src/internal/solid-chart-mesh/orientSolidChart.ts:40), `5` (src/internal/solid-chart-mesh/orientSolidChart.ts:74), `4` (src/internal/solid-chart-mesh/orientSolidChart.ts:75), `1e-135` (src/internal/solid-chart-mesh/orientSolidChart.ts:81) (18 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `segmentsMeet` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/planar-outline/segmentsMeet.test.ts). Repair: add a test of src/architecture/AutoMovieGeometryPlanarGeometry.ts:218 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
