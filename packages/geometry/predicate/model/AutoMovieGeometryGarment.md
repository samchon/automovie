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

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.heldParticles

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The public declaration and heldGarmentParticles depend on named openings and the garment cut type. Neither chooses a body, pose or asset. Moving the chart selection to the cut owner would leave a subject-independent segment query.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

heldGarmentParticles visits declared holds and their matching rim segments. measureOff uses the closest point on a finite segment from Ericson, Real-Time Collision Detection, section 5.1.2. segmentShare and clampUnitInterval restrict the projection to [0, 1], using the start for a span of zero square. The band includes points exactly at the declared depth in metres. hypotBinary64 uses the LAPACK norm scaling rule and fdlibm's exact scaling by 2 to the power of plus or minus 600. Outside the interval from 2 to the power of -450 to 2 to the power of 500, this keeps the largest finite component's square representable. powerOfTwo uses the eight bytes, upper word at byte four, 20 low mantissa bits in that word and exponent bias 1023 of IEEE 754 binary64. A length outside the range returns infinity. The method has no iteration limit. It compares each point on the named chart with each matching segment once per hold.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/model/AutoMovieGeometryGarment.test.ts calls heldParticles on disconnected triangles and a bent four-sided rim in 'holds both ends' and 'shares a band'. The tests vary identifiers, scale, axis orientation and the threshold at which another particle joins the band. With no holds no particle is constrained.

- satisfied: true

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

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.measureThickness

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The signature and measureGarmentThickness read garment panels and fabric directly. The field interpolation needs only a triangle index, the source material value and an optional corner field. The cut owner could supply these without exposing garment types.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

measureGarmentThickness takes barycentric coordinates at the centroid (Ericson, Real-Time Collision Detection, section 3.4). The three dimensionless corner counts have equal weight 1/3. Absent counts mean one ply. If the sum overflows, dividing each term by four, the first power of two above three, keeps the sum finite. Restoring that factor after division leaves an infinite product visible if the finished thickness is beyond binary64. The operation builds one panel index, then reads each triangle once, without iteration limits or tolerances.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/model/AutoMovieGeometryGarment.test.ts calls measureThickness on two independent charts and on two adjacent triangles in 'measures full thickness', 'shares a band' and 'keeps a representable ply mean'. It varies scale, panel names, axis orientation, corner order, material and ply distribution. An empty index has only a nominal thickness. When no effective thickness differs from that value, a face table would repeat it everywhere.

- satisfied: true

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
