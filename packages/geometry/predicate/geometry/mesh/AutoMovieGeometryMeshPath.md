# src/geometry/mesh/AutoMovieGeometryMeshPath.ts#AutoMovieGeometryMeshPath.ascend

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`ascend`, `h`, `along`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `ascend` (src/geometry/mesh/AutoMovieGeometryMeshPath.ts:229) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`ascend`, `ascendLoopSupport`) was read in full. Method: 1D superlevel-set persistence loop climb (`src/internal/mesh-path/ascendLoopSupport.ts`, citing Edelsbrunner, Letscher and Zomorodian 2002), parameterized solely by caller `tolerance`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/mesh/AutoMovieGeometryMeshPath.test.ts, 'AutoMovieGeometryMeshPath ascends hills and reads shoulders and sector pieces across scales', calls `ascend` through the public namespace across scales `1e-2`, `1`, `1e2` and verifies climbing to the hill crest.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshPath.ts#AutoMovieGeometryMeshPath.centroid

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`centroid`, `newell`, `newellPolygonVector`, `AutoMovieGeometrySolidVector.{scale,dot,cross,sub,add}`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `centroid` (src/geometry/mesh/AutoMovieGeometryMeshPath.ts:401) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`centroid`, `newell`, `AutoMovieGeometrySolidVector`, `hypotBinary64`) was read in full. Method: signed triangle-fan area-weighted centroid projected onto the unit Newell plane normal (`centroid` in `AutoMovieGeometryMeshPath.ts`, Tampieri *Graphics Gems III* 1992). Returns `null` when `points.length < 3` or Newell area length is `0` (collinear/zero-area polygon). There is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/mesh/AutoMovieGeometryMeshPath.test.ts, 'AutoMovieGeometryMeshPath locates oriented section paths and computes independent polygon normals and centres' and 'AutoMovieGeometryMeshPath ascends hills and reads shoulders and sector pieces across scales', call `centroid` through the public namespace on XY and YZ planes across scales `1e-2`, `1`, `1e2` and verify `null` on `< 3` and collinear points.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshPath.ts#AutoMovieGeometryMeshPath.cut

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `cut` holds 96 declarations (1984 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/mesh/AutoMovieGeometryMeshPath.ts:48 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `cut` holds 96 declarations (1984 lines) and was not read in full. 15 of 96 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `8` (src/internal/solid-chart-mesh/orientSolidChart.ts:40) (51 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `cut` (src/geometry/mesh/AutoMovieGeometryMeshPath.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/mesh/AutoMovieGeometryMeshPath.ts:48 and name it here.

- satisfied: false

# src/geometry/mesh/AutoMovieGeometryMeshPath.ts#AutoMovieGeometryMeshPath.newell

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`newell`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `newell` (src/geometry/mesh/AutoMovieGeometryMeshPath.ts:379) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`newell`, `newellPolygonVector`) was read in full. Method: Newell's polygon vector area formula (`src/internal/mesh-path/newellPolygonVector.ts`, citing Tampieri, *Graphics Gems III* 1992); returns `[0, 0, 0]` for fewer than three vertices.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/mesh/AutoMovieGeometryMeshPath.test.ts, 'AutoMovieGeometryMeshPath locates oriented section paths and computes independent polygon normals and centres' and 'AutoMovieGeometryMeshPath ascends hills and reads shoulders and sector pieces across scales', call `newell` through the public namespace on XY and YZ planes across scales `1e-2`, `1`, `1e2` and both windings.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshPath.ts#AutoMovieGeometryMeshPath.pieces

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`pieces`, `measureTuplePlanarArea`, `along`, `tangent`, `corner`, `crossing`, `piece`, `hypotBinary64`, `atan2Binary64`, `PARALLEL`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `pieces` (src/geometry/mesh/AutoMovieGeometryMeshPath.ts:266) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`pieces`, `measureTuplePlanarArea`, `corner`, `crossing`, `piece`, `atan2Binary64`, `hypotBinary64`) was read in full. Method: splits each conic sector between adjacent support directions at its outermost shoulder-bar crossing `M + t (A - M)` and computes both sub-arc conic shoulders and corner reaches (Farin *Curves and Surfaces for CAGD*; `AutoMovieGeometryMeshPath.ts`). `PARALLEL = 4 * Number.EPSILON` is derived from unit-direction cross-product rounding error; parallel or uncrossed sectors return `null` fields.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/mesh/AutoMovieGeometryMeshPath.test.ts, 'AutoMovieGeometryMeshPath ascends hills and reads shoulders and sector pieces across scales', calls `pieces` through the public namespace across scales `1e-2`, `1`, `1e2` and verifies `null` split/angle/shoulders for opposite directions.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshPath.ts#AutoMovieGeometryMeshPath.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`read`, `along`, `tangent`, `corner`, `crossing`, `features`, `measureTuplePlanarArea`, `hypotBinary64`, `atan2Binary64`, `PARALLEL`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `read` (src/geometry/mesh/AutoMovieGeometryMeshPath.ts:165) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`read`, `features`, `corner`, `crossing`, `measureTuplePlanarArea`, `atan2Binary64`, `hypotBinary64`) was read in full. Method: support-function extent and touch reading with 1D persistence hysteresis crest/notch extraction (`features`, Edelsbrunner et al. 2002) and adjacent support-line corner intersection (`corner`, `PARALLEL = 4 * Number.EPSILON`). Parallel support lines return `{ rho: null, reach: null }`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/mesh/AutoMovieGeometryMeshPath.test.ts, 'AutoMovieGeometryMeshPath reads a loop along any number of support directions', calls `read` through the public namespace with 6, 3, and 2 (opposite) directions, verifying exact inradii, reaches, and `{ rho: null, reach: null }` for parallel support lines.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshPath.ts#AutoMovieGeometryMeshPath.shoulder

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`shoulder`, `piece`, `crossing`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `shoulder` (src/geometry/mesh/AutoMovieGeometryMeshPath.ts:349) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`shoulder`, `piece`, `crossing`, `hypotBinary64`) was read in full. Method: intersects the end tangent rays `P0 + a T0 = P2 - b T2` (`a, b > 0`) to form the rational quadratic conic control point `A` and measures the outermost arc crossing along `M -> A` (Farin *Curves and Surfaces for CAGD*). Returns `[null, null]` for `< 2` points or non-converging/parallel tangents, and `[null, reach]` when the arc misses `M -> A`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/mesh/AutoMovieGeometryMeshPath.test.ts, 'AutoMovieGeometryMeshPath ascends hills and reads shoulders and sector pieces across scales', calls `shoulder` through the public namespace across scales `1e-2`, `1`, `1e2`, verifying valid shoulders/reaches and `[null, null]` for `< 2` points and parallel tangents.

- satisfied: true
