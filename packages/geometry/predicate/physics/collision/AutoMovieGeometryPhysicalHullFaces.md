# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.build

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `build` holds 30 declarations (1935 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts:29 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `build` holds 30 declarations (1935 lines) and was not read in full. 5 of 30 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/convex-hull/physical-hull/buildPhysicalHullFaces.ts:101), `4` (src/internal/convex-hull/physical-hull/buildPhysicalHullFaces.ts:118), `1e-12` (src/internal/mesh-topology/weldDistance.ts:15), `8` (src/internal/convex-hull/physical-hull/physicalHullPlanes.ts:81) (16 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 2 test file(s) name `build` (src/physics/collision/AutoMovieGeometryPhysicalHull.test.ts, packages/physics/src/physics/dynamics/AutoMovieGeometryPhysics.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts:29 and name it here.

- satisfied: false

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.copyHull

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `copyHull` holds 7 declarations (246 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts:43 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `copyHull` holds 7 declarations (246 lines) and was not read in full. 0 of 7 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e150` (src/internal/convex-hull/physical-hull/installPhysicalHullTables.ts:80), `4` (src/internal/convex-hull/physical-hull/physicalHullFlat.ts:20), `5` (src/internal/convex-hull/physical-hull/physicalHullFlat.ts:58), `6` (src/internal/convex-hull/physical-hull/physicalHullFlat.ts:59) (10 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `copyHull` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/convex-hull/physical-hull/copyPhysicalHullFaces.test.ts). Repair: add a test of src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts:43 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.mirrorHull

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `mirrorHull` holds 21 declarations (645 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts:99 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `mirrorHull` holds 21 declarations (645 lines) and was not read in full. 1 of 21 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e150` (src/internal/convex-hull/physical-hull/installPhysicalHullTables.ts:80), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6) (15 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `mirrorHull` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/convex-hull/physical-hull/mirrorPhysicalHullFaces.test.ts, src/internal/convex-hull/physical-hull/physicalHullQueries.test.ts). Repair: add a test of src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts:99 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.mirrorX

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`mirrorX`, `mirrorPhysicalHullPoints`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `mirrorX` (src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts:55) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`mirrorX`, `mirrorPhysicalHullPoints`) was read in full. Method: reflection in X or translation of each point. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `mirrorX` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/convex-hull/physical-hull/physicalHullQueries.test.ts). Repair: add a test of src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts:55 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.shift

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`shift`, `shiftPhysicalHullPoints`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `shift` (src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts:68) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`shift`, `shiftPhysicalHullPoints`) was read in full. Method: reflection in X or translation of each point. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `shift` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/convex-hull/physical-hull/shiftPhysicalHullFaces.test.ts). Repair: add a test of src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts:68 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.shiftHull

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `shiftHull` holds 6 declarations (262 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts:82 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `shiftHull` holds 6 declarations (262 lines) and was not read in full. 0 of 6 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e150` (src/internal/convex-hull/physical-hull/shiftPhysicalHullFaces.ts:48), `4` (src/internal/convex-hull/physical-hull/shiftPhysicalHullFaces.ts:76), `7` (src/internal/convex-hull/physical-hull/shiftPhysicalHullFaces.ts:95), `8` (src/internal/convex-hull/physical-hull/shiftPhysicalHullFaces.ts:96) (10 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `shiftHull` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/convex-hull/physical-hull/shiftPhysicalHullFaces.test.ts). Repair: add a test of src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts:82 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
