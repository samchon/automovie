# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.appendServiceCrossings

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `appendServiceCrossings` holds 121 declarations (3654 lines) and was not read in full. The call path reaches `appendServiceCrossings` (src/service/AutoMovieGeometryService.ts:113), which knows building services: ports, drains, sleeves and wet zones. 11 more declarations on the path carry such knowledge, among them `appendServiceCrossings`, `prepareServiceSpaces`, `at`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `appendServiceCrossings` holds 121 declarations (3654 lines) and was not read in full. 27 of 121 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-9` (src/internal/built-space-volume/prepareBuiltSpaceContainment.ts:34), `4` (src/internal/mesh-winding/createMeshWindingQuery.ts:217), `16` (src/internal/mesh-winding/createMeshWindingQuery.ts:238), `1e-150` (src/internal/mesh-winding/createMeshWindingQuery.ts:354) (94 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `appendServiceCrossings` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/service-crossings/appendServiceCrossings.test.ts). Repair: add a test of src/service/AutoMovieGeometryService.ts:113 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.appendServiceInsideSpace

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `appendServiceInsideSpace` holds 120 declarations (3593 lines) and was not read in full. The call path reaches `appendServiceInsideSpace` (src/service/AutoMovieGeometryService.ts:136), which knows building services: ports, drains, sleeves and wet zones. 10 more declarations on the path carry such knowledge, among them `appendServiceInsideSpace`, `prepareServiceSpaces`, `builtSpaceStatesVolume`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `appendServiceInsideSpace` holds 120 declarations (3593 lines) and was not read in full. 27 of 120 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-9` (src/internal/built-space-volume/prepareBuiltSpaceContainment.ts:34), `4` (src/internal/mesh-winding/createMeshWindingQuery.ts:217), `16` (src/internal/mesh-winding/createMeshWindingQuery.ts:238), `1e-150` (src/internal/mesh-winding/createMeshWindingQuery.ts:354) (94 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `appendServiceInsideSpace` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/service-crossings/appendServiceInsideSpace.test.ts). Repair: add a test of src/service/AutoMovieGeometryService.ts:136 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.appendServiceNetworkCapacity

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `appendServiceNetworkCapacity` holds 7 declarations (176 lines) and was not read in full. The call path reaches `appendServiceNetworkCapacity` (src/service/AutoMovieGeometryService.ts:143), which knows building services: ports, drains, sleeves and wet zones. 6 more declarations on the path carry such knowledge, among them `appendServiceNetworkCapacity`, `serviceSystemLoad`, `walkServiceSystem`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `appendServiceNetworkCapacity` holds 7 declarations (176 lines) and was not read in full. 0 of 7 declarations carry a citation-like comment. No numeral above 3 was found. The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `appendServiceNetworkCapacity` (src/service/AutoMovieGeometryService.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/service/AutoMovieGeometryService.ts:143 and name it here.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.appendServiceNetworkInterference

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `appendServiceNetworkInterference` holds 494 declarations (14887 lines) and was not read in full. The call path reaches `appendServiceNetworkInterference` (src/service/AutoMovieGeometryService.ts:152), which knows building services: ports, drains, sleeves and wet zones. 22 more declarations on the path carry such knowledge, among them `appendServiceNetworkInterference`, `bounds`, `serviceSegmentSpanBounds`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `appendServiceNetworkInterference` holds 494 declarations (14887 lines) and was not read in full. 58 of 494 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-12` (src/internal/mesh-topology/weldDistance.ts:15), `14` (src/internal/surface-gap/createSurfaceGapWorkspace.ts:23), `12` (src/internal/surface-gap/createSurfaceGapWorkspace.ts:24), `4` (src/internal/surface-gap/createSurfaceGapWorkspace.ts:30) (262 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `appendServiceNetworkInterference` (src/service/AutoMovieGeometryService.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/service/AutoMovieGeometryService.ts:152 and name it here.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.appendServiceNetworkNodes

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `appendServiceNetworkNodes` holds 122 declarations (3726 lines) and was not read in full. The call path reaches `appendServiceNetworkNodes` (src/service/AutoMovieGeometryService.ts:165), which knows building services: ports, drains, sleeves and wet zones. 12 more declarations on the path carry such knowledge, among them `appendServiceNetworkNodes`, `prepareServiceSpaces`, `appendServiceInsideSpace`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `appendServiceNetworkNodes` holds 122 declarations (3726 lines) and was not read in full. 27 of 122 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-9` (src/internal/built-space-volume/prepareBuiltSpaceContainment.ts:34), `4` (src/internal/mesh-winding/createMeshWindingQuery.ts:217), `16` (src/internal/mesh-winding/createMeshWindingQuery.ts:238), `1e-150` (src/internal/mesh-winding/createMeshWindingQuery.ts:354) (94 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `appendServiceNetworkNodes` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/service-network/appendServiceNetworkNodes.test.ts). Repair: add a test of src/service/AutoMovieGeometryService.ts:165 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.appendServiceNetworkSegments

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `appendServiceNetworkSegments` holds 154 declarations (4619 lines) and was not read in full. The call path reaches `appendServiceNetworkSegments` (src/service/AutoMovieGeometryService.ts:176), which knows building services: ports, drains, sleeves and wet zones. 14 more declarations on the path carry such knowledge, among them `appendServiceNetworkSegments`, `prepareServiceSpaces`, `serviceReach`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `appendServiceNetworkSegments` holds 154 declarations (4619 lines) and was not read in full. 30 of 154 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-12` (src/internal/mesh-topology/weldDistance.ts:15), `1e-9` (src/internal/built-space-volume/prepareBuiltSpaceContainment.ts:34), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5) (97 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `appendServiceNetworkSegments` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/service-network/appendServiceNetworkSegments.test.ts). Repair: add a test of src/service/AutoMovieGeometryService.ts:176 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.appendServiceNetworkSystems

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `appendServiceNetworkSystems` holds 3 declarations (142 lines) and was not read in full. The call path reaches `appendServiceNetworkSystems` (src/service/AutoMovieGeometryService.ts:183), which knows building services: ports, drains, sleeves and wet zones. 2 more declarations on the path carry such knowledge, among them `appendServiceNetworkSystems`, `FLOWS`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `appendServiceNetworkSystems` holds 3 declarations (142 lines) and was not read in full. 0 of 3 declarations carry a citation-like comment. No numeral above 3 was found. The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `appendServiceNetworkSystems` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/service-network/appendServiceNetworkSystems.test.ts). Repair: add a test of src/service/AutoMovieGeometryService.ts:183 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.appendServiceSleeveOnFace

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `appendServiceSleeveOnFace` holds 105 declarations (1708 lines) and was not read in full. The call path reaches `appendServiceSleeveOnFace` (src/service/AutoMovieGeometryService.ts:212), which knows building services: ports, drains, sleeves and wet zones. 2 more declarations on the path carry such knowledge, among them `appendServiceSleeveOnFace`, `sleeveCorners`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `appendServiceSleeveOnFace` holds 105 declarations (1708 lines) and was not read in full. 17 of 105 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-12` (src/internal/mesh-topology/weldDistance.ts:15), `1000` (src/internal/rotation/ORDINARY_QUATERNION_SQUARED_MIN.ts:6), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5) (80 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `appendServiceSleeveOnFace` (src/service/AutoMovieGeometryService.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/service/AutoMovieGeometryService.ts:212 and name it here.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.lowerServiceNetwork

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `lowerServiceNetwork` holds 653 declarations (20304 lines) and was not read in full. The call path reaches `lowerServiceNetwork` (src/service/AutoMovieGeometryService.ts:234), which knows building services: ports, drains, sleeves and wet zones. 61 more declarations on the path carry such knowledge, among them `lowerServiceNetwork`, `countSides`, `validateServiceNetwork`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `lowerServiceNetwork` holds 653 declarations (20304 lines) and was not read in full. 74 of 653 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0xffff_ffff` (src/internal/service-staging/lowerServiceNetwork.ts:86), `6` (src/internal/service-staging/lowerServiceNetwork.ts:87), `360` (src/internal/service-staging/lowerServiceNetwork.ts:110), `4` (src/internal/model-form/roundSegments.ts:46) (335 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `lowerServiceNetwork` (src/service/AutoMovieGeometryService.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/service/AutoMovieGeometryService.ts:234 and name it here.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.lowerWetZoneDrainage

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `lowerWetZoneDrainage` holds 8 declarations (347 lines) and was not read in full. The call path reaches `lowerWetZoneDrainage` (src/service/AutoMovieGeometryService.ts:251), which knows building services: ports, drains, sleeves and wet zones. 7 more declarations on the path carry such knowledge, among them `lowerWetZoneDrainage`, `readCell`, `cellOf`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `lowerWetZoneDrainage` holds 8 declarations (347 lines) and was not read in full. 0 of 8 declarations carry a citation-like comment. No numeral above 3 was found. The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `lowerWetZoneDrainage` (src/service/AutoMovieGeometryService.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/service/AutoMovieGeometryService.ts:251 and name it here.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.portOwners

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure (`portOwners`, `portOwners`, `indexServicePorts`) was read in full. The call path reaches `portOwners` (src/service/AutoMovieGeometryService.ts:258), which knows building services: ports, drains, sleeves and wet zones. 2 more declarations on the path carry such knowledge, among them `portOwners`, `indexServicePorts`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`portOwners`, `portOwners`, `indexServicePorts`) was read in full. Method: the stated selection, translation or sum over the network's records. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `portOwners` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/service-network/indexServicePorts.test.ts). Repair: add a test of src/service/AutoMovieGeometryService.ts:258 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.portRecords

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure (`portRecords`, `portRecords`, `indexServicePorts`) was read in full. The call path reaches `portRecords` (src/service/AutoMovieGeometryService.ts:265), which knows building services: ports, drains, sleeves and wet zones. 2 more declarations on the path carry such knowledge, among them `portRecords`, `indexServicePorts`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`portRecords`, `portRecords`, `indexServicePorts`) was read in full. Method: the stated selection, translation or sum over the network's records. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `portRecords` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/service-network/appendServiceNetworkSegments.test.ts, src/internal/service-network/indexServicePorts.test.ts). Repair: add a test of src/service/AutoMovieGeometryService.ts:265 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.routeDistanceSquared

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `routeDistanceSquared` holds 4 declarations (62 lines) and was not read in full. The call path reaches `routeDistanceSquared` (src/service/AutoMovieGeometryService.ts:276), which measures a building-service run typed on `IAutoMovieServiceSegment`: the arithmetic is generic polyline geometry, but its name and input carry the service subject. 1 more declarations on the path carry such knowledge, among them `routeDistanceSquared`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `routeDistanceSquared` holds 4 declarations (62 lines) and was not read in full. 1 of 4 declarations carry a citation-like comment. No numeral above 3 was found. The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `routeDistanceSquared` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/service-geometry/routeDistanceSquared.test.ts). Repair: add a test of src/service/AutoMovieGeometryService.ts:276 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.routeLength

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `routeLength` holds 9 declarations (75 lines) and was not read in full. The call path reaches `routeLength` (src/service/AutoMovieGeometryService.ts:284), which measures a building-service run typed on `IAutoMovieServiceSegment`: the arithmetic is generic polyline geometry, but its name and input carry the service subject. 1 more declarations on the path carry such knowledge, among them `routeLength`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `routeLength` holds 9 declarations (75 lines) and was not read in full. 1 of 9 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `4` (src/internal/binary64/binary64Operations/powerOfTwo.ts:9) (7 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `routeLength` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/service-geometry/routeLength.test.ts). Repair: add a test of src/service/AutoMovieGeometryService.ts:284 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.serviceAnalysisSupport

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `serviceAnalysisSupport` holds 3 declarations (123 lines) and was not read in full. The call path reaches `serviceAnalysisSupport` (src/service/AutoMovieGeometryService.ts:295), which knows building services: ports, drains, sleeves and wet zones. 2 more declarations on the path carry such knowledge, among them `serviceAnalysisSupport`, `builtSpaceStatesVolume`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `serviceAnalysisSupport` holds 3 declarations (123 lines) and was not read in full. 0 of 3 declarations carry a citation-like comment. No numeral above 3 was found. The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `serviceAnalysisSupport` (src/service/AutoMovieGeometryService.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/service/AutoMovieGeometryService.ts:295 and name it here.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.serviceEnvelopeObstructions

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure (`serviceEnvelopeObstructions`, `serviceEnvelopeObstructions`, `serviceMaintenanceBounds`, `propBoundsOverlap`) was read in full. The call path reaches `serviceEnvelopeObstructions` (src/service/AutoMovieGeometryService.ts:307), which knows building services: ports, drains, sleeves and wet zones. 2 more declarations on the path carry such knowledge, among them `serviceEnvelopeObstructions`, `serviceMaintenanceBounds`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`serviceEnvelopeObstructions`, `serviceEnvelopeObstructions`, `serviceMaintenanceBounds`, `propBoundsOverlap`) was read in full. Method: the stated selection, translation or sum over the network's records. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `serviceEnvelopeObstructions` (src/service/AutoMovieGeometryService.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/service/AutoMovieGeometryService.ts:307 and name it here.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.serviceMaintenanceBounds

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure (`serviceMaintenanceBounds`, `serviceMaintenanceBounds`) was read in full. The call path reaches `serviceMaintenanceBounds` (src/service/AutoMovieGeometryService.ts:318), which knows building services: ports, drains, sleeves and wet zones. 1 more declarations on the path carry such knowledge, among them `serviceMaintenanceBounds`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`serviceMaintenanceBounds`, `serviceMaintenanceBounds`) was read in full. Method: the stated selection, translation or sum over the network's records. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `serviceMaintenanceBounds` (src/service/AutoMovieGeometryService.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/service/AutoMovieGeometryService.ts:318 and name it here.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.serviceNetworkSchematic

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `serviceNetworkSchematic` holds 16 declarations (312 lines) and was not read in full. The call path reaches `serviceNetworkSchematic` (src/service/AutoMovieGeometryService.ts:332), which knows building services: ports, drains, sleeves and wet zones. 8 more declarations on the path carry such knowledge, among them `serviceNetworkSchematic`, `findServiceSystem`, `portOwners`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `serviceNetworkSchematic` holds 16 declarations (312 lines) and was not read in full. 1 of 16 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `4` (src/internal/binary64/binary64Operations/powerOfTwo.ts:9) (7 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `serviceNetworkSchematic` (src/service/AutoMovieGeometryService.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/service/AutoMovieGeometryService.ts:332 and name it here.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.serviceSegmentBounds

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `serviceSegmentBounds` holds 66 declarations (785 lines) and was not read in full. The call path reaches `serviceSegmentBounds` (src/service/AutoMovieGeometryService.ts:343), which knows building services: ports, drains, sleeves and wet zones. 5 more declarations on the path carry such knowledge, among them `serviceSegmentBounds`, `serviceSegmentSpanBounds`, `serviceRings`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `serviceSegmentBounds` holds 66 declarations (785 lines) and was not read in full. 4 of 66 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0.9` (src/internal/service-geometry/serviceRings.ts:83), `1e-12` (src/internal/mesh-topology/weldDistance.ts:15), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5) (65 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `serviceSegmentBounds` (src/service/AutoMovieGeometryService.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/service/AutoMovieGeometryService.ts:343 and name it here.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.serviceSegmentClashes

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `serviceSegmentClashes` holds 488 declarations (14766 lines) and was not read in full. The call path reaches `serviceSegmentClashes` (src/service/AutoMovieGeometryService.ts:356), which knows building services: ports, drains, sleeves and wet zones. 17 more declarations on the path carry such knowledge, among them `serviceSegmentClashes`, `serviceSegmentSpanBounds`, `portOwners`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `serviceSegmentClashes` holds 488 declarations (14766 lines) and was not read in full. 58 of 488 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `14` (src/internal/surface-gap/createSurfaceGapWorkspace.ts:23), `12` (src/internal/surface-gap/createSurfaceGapWorkspace.ts:24), `4` (src/internal/surface-gap/createSurfaceGapWorkspace.ts:30), `9` (src/internal/surface-gap/createSurfaceGapTriangle.ts:7) (262 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `serviceSegmentClashes` (src/service/AutoMovieGeometryService.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/service/AutoMovieGeometryService.ts:356 and name it here.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.serviceSegmentSpanBounds

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `serviceSegmentSpanBounds` holds 65 declarations (711 lines) and was not read in full. The call path reaches `serviceSegmentSpanBounds` (src/service/AutoMovieGeometryService.ts:367), which knows building services: ports, drains, sleeves and wet zones. 4 more declarations on the path carry such knowledge, among them `serviceSegmentSpanBounds`, `serviceRings`, `enclose`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `serviceSegmentSpanBounds` holds 65 declarations (711 lines) and was not read in full. 4 of 65 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0.9` (src/internal/service-geometry/serviceRings.ts:83), `1e-12` (src/internal/mesh-topology/weldDistance.ts:15), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5) (65 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `serviceSegmentSpanBounds` (src/service/AutoMovieGeometryService.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/service/AutoMovieGeometryService.ts:367 and name it here.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.serviceSystemLoad

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure (`serviceSystemLoad`, `serviceSystemLoad`) was read in full. The call path reaches `serviceSystemLoad` (src/service/AutoMovieGeometryService.ts:379), which knows building services: ports, drains, sleeves and wet zones. 1 more declarations on the path carry such knowledge, among them `serviceSystemLoad`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`serviceSystemLoad`, `serviceSystemLoad`) was read in full. Method: the stated selection, translation or sum over the network's records. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `serviceSystemLoad` (src/service/AutoMovieGeometryService.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/service/AutoMovieGeometryService.ts:379 and name it here.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.serviceSystemReach

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `serviceSystemReach` holds 7 declarations (150 lines) and was not read in full. The call path reaches `serviceSystemReach` (src/service/AutoMovieGeometryService.ts:393), which knows building services: ports, drains, sleeves and wet zones. 6 more declarations on the path carry such knowledge, among them `serviceSystemReach`, `findServiceSystem`, `walkServiceSystem`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `serviceSystemReach` holds 7 declarations (150 lines) and was not read in full. 0 of 7 declarations carry a citation-like comment. No numeral above 3 was found. The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `serviceSystemReach` (src/service/AutoMovieGeometryService.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/service/AutoMovieGeometryService.ts:393 and name it here.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.validateServiceNetwork

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `validateServiceNetwork` holds 617 declarations (19359 lines) and was not read in full. The call path reaches `validateServiceNetwork` (src/service/AutoMovieGeometryService.ts:406), which knows building services: ports, drains, sleeves and wet zones. 53 more declarations on the path carry such knowledge, among them `validateServiceNetwork`, `prepareServiceSpaces`, `portRecords`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `validateServiceNetwork` holds 617 declarations (19359 lines) and was not read in full. 72 of 617 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-6` (src/internal/rig-reading/UNIT_TOLERANCE.ts:7), `1e-12` (src/internal/mesh-topology/weldDistance.ts:15), `14` (src/internal/surface-gap/createSurfaceGapWorkspace.ts:23), `12` (src/internal/surface-gap/createSurfaceGapWorkspace.ts:24) (318 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `validateServiceNetwork` (src/service/AutoMovieGeometryService.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/service/AutoMovieGeometryService.ts:406 and name it here.

- satisfied: false

# src/service/AutoMovieGeometryService.ts#AutoMovieGeometryService.validateWetZones

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `validateWetZones` holds 21 declarations (620 lines) and was not read in full. The call path reaches `validateWetZones` (src/service/AutoMovieGeometryService.ts:421), which knows building services: ports, drains, sleeves and wet zones. 4 more declarations on the path carry such knowledge, among them `validateWetZones`, `citedBoundaries`, `wastePortsOf`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `validateWetZones` holds 21 declarations (620 lines) and was not read in full. 1 of 21 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-6` (src/internal/rig-reading/UNIT_TOLERANCE.ts:7), `2.2250738585072014e-308` (src/internal/binary64/MINIMUM_NORMAL_BINARY64.ts:6), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5) (9 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `validateWetZones` (src/service/AutoMovieGeometryService.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/service/AutoMovieGeometryService.ts:421 and name it here.

- satisfied: false
