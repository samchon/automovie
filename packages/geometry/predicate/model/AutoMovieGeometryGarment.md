# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.coarsen

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `coarsen` holds 195 declarations (5518 lines) and was not read in full. The call path reaches `coarsen` (src/model/AutoMovieGeometryGarment.ts:34), which knows garments and cloth. 53 more declarations on the path carry such knowledge, among them `coarsenGarment`, `sewPanels`, `cutNear`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `coarsen` holds 195 declarations (5518 lines) and was not read in full. 31 of 195 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/garment-cut/sewPanels.ts:291), `0xffffffff` (src/internal/garment-cut/cutOpening.ts:19), `1e-12` (src/internal/mesh-topology/weldDistance.ts:15), `1e-2` (src/internal/garment-cut/cutPairs.ts:63) (97 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `coarsen` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/garment-cut/coarsenGarment.test.ts). Repair: add a test of src/model/AutoMovieGeometryGarment.ts:34 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.install

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `install` holds 854 declarations (28163 lines) and was not read in full. The call path reaches `install` (src/model/AutoMovieGeometryGarment.ts:24), which knows garments and cloth. 142 more declarations on the path carry such knowledge, among them `installCut`, `CUT_QUERY`, `cutGarment`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `install` holds 854 declarations (28163 lines) and was not read in full. 104 of 854 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `180` (src/internal/garment-cut/evaluateFigures.ts:119), `90` (src/internal/garment-cut/evaluateFigures.ts:120), `6` (src/internal/garment-cut/sewPanels.ts:291), `4` (src/internal/binary64/binary64Operations/atan2Binary64.ts:46) (380 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `install` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/model/AutoMovieGeometryGarment.ts:24 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.namePart

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure (`namePart`, `nameGarmentPart`) was read in full. The call path reaches `namePart` (src/model/AutoMovieGeometryGarment.ts:104), which knows garments and cloth. 1 more declarations on the path carry such knowledge, among them `nameGarmentPart`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`namePart`, `nameGarmentPart`) was read in full. Method: the stated naming or last-shut-closure rule. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `namePart` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/model/AutoMovieGeometryGarment.ts:104 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.placeSolids

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `placeSolids` holds 88 declarations (1249 lines) and was not read in full. The call path reaches `placeSolids` (src/model/AutoMovieGeometryGarment.ts:115), which knows garments and cloth. 7 more declarations on the path carry such knowledge, among them `placeGarmentSolids`, `readGarmentSite`, `nameGarmentPart`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `placeSolids` holds 88 declarations (1249 lines) and was not read in full. 6 of 88 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/rotation/readBasisQuaternion.ts:40), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6) (65 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `placeSolids` (src/internal/garment-cut/cutGarment.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/model/AutoMovieGeometryGarment.ts:115 and name it here.

- satisfied: false

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.prepareFinish

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `prepareFinish` holds 120 declarations (2172 lines) and was not read in full. The call path reaches `prepareFinish` (src/model/AutoMovieGeometryGarment.ts:55), which knows garments and cloth. 13 more declarations on the path carry such knowledge, among them `finishGarments`, `prepareGarmentDrawing`, `prepareGarmentLips`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareFinish` holds 120 declarations (2172 lines) and was not read in full. 16 of 120 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `64` (src/internal/garment-finish/partGarmentDrawings.ts:63), `6` (src/internal/garment-finish/partGarmentDrawings.ts:95), `4` (src/internal/garment-finish/partGarmentDrawings.ts:106), `5` (src/internal/garment-finish/partGarmentDrawings.ts:107) (199 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `prepareFinish` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/garment-finish/finishGarments.test.ts). Repair: add a test of src/model/AutoMovieGeometryGarment.ts:55 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.readSite

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `readSite` holds 75 declarations (941 lines) and was not read in full. The call path reaches `readSite` (src/model/AutoMovieGeometryGarment.ts:80), which knows garments and cloth. 5 more declarations on the path carry such knowledge, among them `readGarmentSite`, `resolveGarmentSite`, `mouth`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `readSite` holds 75 declarations (941 lines) and was not read in full. 3 of 75 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/rotation/readBasisQuaternion.ts:40), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6) (64 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `readSite` (src/internal/garment-cut/cutGarment.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/model/AutoMovieGeometryGarment.ts:80 and name it here.

- satisfied: false

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.resolveSite

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure (`resolveSite`, `resolveGarmentSite`) was read in full. The call path reaches `resolveSite` (src/model/AutoMovieGeometryGarment.ts:66), which knows garments and cloth. 1 more declarations on the path carry such knowledge, among them `resolveGarmentSite`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`resolveSite`, `resolveGarmentSite`) was read in full. Method: the stated naming or last-shut-closure rule. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `resolveSite` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/model/AutoMovieGeometryGarment.ts:66 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.rimWeights

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `rimWeights` holds 11 declarations (119 lines) and was not read in full. The call path reaches `rimWeights` (src/model/AutoMovieGeometryGarment.ts:92), which knows garments and cloth. 1 more declarations on the path carry such knowledge, among them `rimWeights`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `rimWeights` holds 11 declarations (119 lines) and was not read in full. 1 of 11 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `4` (src/internal/binary64/binary64Operations/powerOfTwo.ts:9) (7 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `rimWeights` (src/internal/garment-cut/rimWeights.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/model/AutoMovieGeometryGarment.ts:92 and name it here.

- satisfied: false
