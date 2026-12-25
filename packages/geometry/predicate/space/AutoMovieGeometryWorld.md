# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.heightfield

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure (`heightfield`, `prepareWorldHeightfield`, `writeWorldHeightfieldAxis`, `worldHeightfieldFinding`) was read in full. It passes through `walkable` from `@automovie/interface` `IAutoMovieWorldSurface`, a name for the action of walking. Repair: rename the interface field to a subject-neutral property name when updating `@automovie/interface`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`heightfield`, `prepareWorldHeightfield`, `writeWorldHeightfieldAxis`, `worldHeightfieldFinding`) was read in full. Method: regular 2D Cartesian heightfield lattice sampling cited to Ericson (2004) §7.1 in src/internal/world-surface-height/prepareWorldHeightfield.ts:11-17. Non-positive/non-finite spacing, dimensions `< 2` or non-integer, unrepresentable/collapsed axis steps, or non-finite sampled heights throw `RangeError`/`Error`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/space/AutoMovieGeometryWorld.test.ts across row-major lattice evaluation, large-origin rounding, and malformed header/non-finite sample rejections.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareGroundHeight

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepareGroundHeight` holds 159 declarations (2904 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/space/AutoMovieGeometryWorld.ts:174 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareGroundHeight` holds 159 declarations (2904 lines) and was not read in full. 25 of 159 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-12` (src/internal/mesh-topology/weldDistance.ts:15), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6) (212 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/space/AutoMovieGeometryWorld.test.ts across stacked flat, sloped ramp, and heightfield surfaces with `below` filtering and off-surface `null` returns.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareGroundSample

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepareGroundSample` holds 160 declarations (2929 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/space/AutoMovieGeometryWorld.ts:191 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareGroundSample` holds 160 declarations (2929 lines) and was not read in full. 26 of 160 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-12` (src/internal/mesh-topology/weldDistance.ts:15), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6) (212 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/space/AutoMovieGeometryWorld.test.ts across flat, oblique plane, seamed/clamped heightfield, and extreme-slope surfaces with uncovered `null` returns.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareGroundSurface

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepareGroundSurface` holds 159 declarations (2909 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/space/AutoMovieGeometryWorld.ts:162 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareGroundSurface` holds 159 declarations (2909 lines) and was not read in full. 25 of 159 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-12` (src/internal/mesh-topology/weldDistance.ts:15), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6) (212 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/space/AutoMovieGeometryWorld.test.ts across stacked flat and sloped surfaces with `below` filtering and off-surface `null` returns.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareGroundSurfaceIndex

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepareGroundSurfaceIndex` holds 158 declarations (2896 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/space/AutoMovieGeometryWorld.ts:151 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareGroundSurfaceIndex` holds 158 declarations (2896 lines) and was not read in full. 25 of 158 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-12` (src/internal/mesh-topology/weldDistance.ts:15), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6) (212 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/space/AutoMovieGeometryWorld.test.ts across stacked flat and oblique ramp surfaces with `below` filtering and off-surface `-1` returns.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareHeightfield

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure (`prepareHeightfield`, `prepareWorldHeightfield`, `writeWorldHeightfieldAxis`, `worldHeightfieldFinding`) was read in full. It passes through `walkable` from `@automovie/interface` `IAutoMovieWorldSurface`, a name for the action of walking. Repair: rename the interface field to a subject-neutral property name when updating `@automovie/interface`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareHeightfield`, `prepareWorldHeightfield`, `writeWorldHeightfieldAxis`, `worldHeightfieldFinding`) was read in full. Method: regular 2D Cartesian heightfield lattice sampling cited to Ericson (2004) §7.1 in src/internal/world-surface-height/prepareWorldHeightfield.ts:11-17. Invalid spacing, non-integer or `< 2` dimensions, unrepresentable axes, or non-finite heights return `{ success: false, value: null, errors }`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/space/AutoMovieGeometryWorld.test.ts across valid row-major lattices and `NaN` origin/sample rejections returning `{ success: false, value: null }`.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareSurfaceHeight

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepareSurfaceHeight` holds 120 declarations (1897 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/space/AutoMovieGeometryWorld.ts:202 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareSurfaceHeight` holds 120 declarations (1897 lines) and was not read in full. 13 of 120 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `14` (src/internal/gradient-noise/GRADIENT_NOISE_2_CURVATURE.ts:11) (199 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/space/AutoMovieGeometryWorld.test.ts across constant, planar ramp, and clamped/bilinear heightfield surfaces at distinct scales and origins.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.ramp

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure (`ramp`, `hypotBinary64`) was read in full. It passes through `walkable` from `@automovie/interface` `IAutoMovieWorldSurface`, a name for the action of walking. Repair: rename the interface field to a subject-neutral property name when updating `@automovie/interface`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`ramp`, `hypotBinary64`) was read in full. Method: unit-direction orthogonal offset rectangle and planar elevation equation `y = originHeight + slopeX * x + slopeZ * z` using overflow/underflow-safe `hypotBinary64` span normalization. Blank ids, degenerate/non-finite endpoints, non-positive/non-finite widths, or unrepresentable plane heights throw `Error`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/space/AutoMovieGeometryWorld.test.ts across axis-aligned and oblique 3-4-5 ramps at varying scales plus `NaN`/degenerate/overflowing input rejections.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.terrain

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure (`terrain`) was read in full. It takes and stores `walkable` (src/space/AutoMovieGeometryWorld.ts:135), a name for the action of walking. Repair: name the property by what the calculation needs, without an action.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`terrain`) was read in full. Method: record construction with a cloned outline. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/space/AutoMovieGeometryWorld.test.ts across distinct polygon scales, heights, walkable flags, and defensive cloning of the supplied polygon.

- satisfied: true
