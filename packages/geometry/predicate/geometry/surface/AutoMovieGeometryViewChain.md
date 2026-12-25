# src/geometry/surface/AutoMovieGeometryViewChain.ts#AutoMovieGeometryViewChain.evaluate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`evaluate`, `evaluate`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `evaluate` (src/geometry/surface/AutoMovieGeometryViewChain.ts:154) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`evaluate`, `evaluate`) was read in full. Method: rational quadratic Bezier conic form (`src/internal/conic/engineViewChain/evaluate.ts`, citing Farin and Hansford *The Essentials of CAGD* ch. 13), with endpoint weights 1 and positive middle weight `arc.weight > 0` stated to ensure a positive denominator on `[0, 1]`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `evaluate` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/conic/engineViewChain/evaluate.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometryViewChain.ts:154 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewChain.ts#AutoMovieGeometryViewChain.jets

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `jets` holds 151 declarations (2135 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/surface/AutoMovieGeometryViewChain.ts:141 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `jets` holds 151 declarations (2135 lines) and was not read in full. 15 of 151 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `8` (src/internal/conic/engineViewChain/jets.ts:64), `5` (src/internal/conic/engineViewChain/jets.ts:65), `7` (src/internal/conic/engineViewChain/jets.ts:93), `4` (src/internal/conic/engineViewChain/jets.ts:94) (232 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `jets` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/conic/engineViewChain/jets.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometryViewChain.ts:141 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewChain.ts#AutoMovieGeometryViewChain.of

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `of` holds 69 declarations (779 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/surface/AutoMovieGeometryViewChain.ts:69 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `of` holds 69 declarations (779 lines) and was not read in full. 5 of 69 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `9` (src/internal/conic/engineViewChain/of.ts:54), `8` (src/internal/conic/engineViewChain/of.ts:113), `4` (src/internal/conic/engineViewChain/of.ts:118), `5` (src/internal/conic/engineViewChain/of.ts:119) (93 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `of` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/conic/engineViewChain/of.test.ts, src/internal/conic/engineViewChain/radius.test.ts, src/internal/conic/engineViewChain/read.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometryViewChain.ts:69 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewChain.ts#AutoMovieGeometryViewChain.primal

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`primal`, `primal`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `primal` (src/geometry/surface/AutoMovieGeometryViewChain.ts:81) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`primal`, `primal`) was read in full. Method: dropping the derivative entries of each jet. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `primal` (src/internal/solid-trace/solidTraceD1Parity.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/surface/AutoMovieGeometryViewChain.ts:81 and name it here.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewChain.ts#AutoMovieGeometryViewChain.radius

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `radius` holds 94 declarations (1155 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/surface/AutoMovieGeometryViewChain.ts:127 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `radius` holds 94 declarations (1155 lines) and was not read in full. 10 of 94 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/conic/engineViewChain/compileChainSection.ts:28), `5` (src/internal/conic/engineViewChain/compileChainSection.ts:29), `6` (src/internal/conic/engineViewChain/compileChainSection.ts:30), `7` (src/internal/conic/engineViewChain/compileChainSection.ts:31) (180 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `radius` (src/internal/loft/engineViewLoft/create.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/surface/AutoMovieGeometryViewChain.ts:127 and name it here.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewChain.ts#AutoMovieGeometryViewChain.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `read` holds 93 declarations (1133 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/surface/AutoMovieGeometryViewChain.ts:96 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `read` holds 93 declarations (1133 lines) and was not read in full. 10 of 93 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/conic/engineViewChain/compileChainSection.ts:28), `5` (src/internal/conic/engineViewChain/compileChainSection.ts:29), `6` (src/internal/conic/engineViewChain/compileChainSection.ts:30), `7` (src/internal/conic/engineViewChain/compileChainSection.ts:31) (180 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `read` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/conic/engineViewChain/read.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometryViewChain.ts:96 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewChain.ts#AutoMovieGeometryViewChain.ringPoints

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `ringPoints` holds 57 declarations (748 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/surface/AutoMovieGeometryViewChain.ts:109 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `ringPoints` holds 57 declarations (748 lines) and was not read in full. 4 of 57 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/conic/engineViewChain/compileChainSection.ts:28), `5` (src/internal/conic/engineViewChain/compileChainSection.ts:29), `6` (src/internal/conic/engineViewChain/compileChainSection.ts:30), `7` (src/internal/conic/engineViewChain/compileChainSection.ts:31) (67 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `ringPoints` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/surface/AutoMovieGeometryViewChain.ts:109 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
