# src/math/optimization/AutoMovieGeometryPlanarHull.ts#AutoMovieGeometryPlanarHull.prepareBoundaryLength

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepareBoundaryLength` holds 9 declarations (103 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/optimization/AutoMovieGeometryPlanarHull.ts:60 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareBoundaryLength` holds 9 declarations (103 lines) and was not read in full. 1 of 9 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `4` (src/internal/binary64/binary64Operations/powerOfTwo.ts:9) (7 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `prepareBoundaryLength` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/convex-hull/planarHull/prepareBoundaryLength.test.ts). Repair: add a test of src/math/optimization/AutoMovieGeometryPlanarHull.ts:60 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/optimization/AutoMovieGeometryPlanarHull.ts#AutoMovieGeometryPlanarHull.preparePerimeter

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `preparePerimeter` holds 14 declarations (241 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/optimization/AutoMovieGeometryPlanarHull.ts:43 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `preparePerimeter` holds 14 declarations (241 lines) and was not read in full. 1 of 14 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `4` (src/internal/binary64/binary64Operations/powerOfTwo.ts:9) (7 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `preparePerimeter` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/convex-hull/planarHull/preparePerimeter.test.ts). Repair: add a test of src/math/optimization/AutoMovieGeometryPlanarHull.ts:43 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/optimization/AutoMovieGeometryPlanarHull.ts#AutoMovieGeometryPlanarHull.prepareVertices

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepareVertices` holds 5 declarations (140 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/optimization/AutoMovieGeometryPlanarHull.ts:22 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareVertices` holds 5 declarations (140 lines) and was not read in full. 0 of 5 declarations carry a citation-like comment. No numeral above 3 was found. The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `prepareVertices` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/convex-hull/planarHull/prepareVertices.test.ts). Repair: add a test of src/math/optimization/AutoMovieGeometryPlanarHull.ts:22 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
