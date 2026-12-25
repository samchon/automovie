# src/geometry/solid/AutoMovieGeometrySolidBlendChain.ts#AutoMovieGeometrySolidBlendChain.of

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `of` holds 540 declarations (12396 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `of` holds 540 declarations (12396 lines) and was not read in full. 32 of 540 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `8` (src/internal/solid-join/solidBlendChainOf.ts:15), `4` (src/internal/solid-join/solidBlendChainOf.ts:15), `1e-3` (src/internal/solid-join/solidBlendChainOf.ts:63), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4) (299 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `of` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidBlendChain.ts:46 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidBlendChain.ts#AutoMovieGeometrySolidBlendChain.strip

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `strip` holds 500 declarations (11425 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `strip` holds 500 declarations (11425 lines) and was not read in full. 21 of 500 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `4` (src/internal/binary64/binary64Operations/powerOfTwo.ts:9) (288 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `strip` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidBlendChain.ts:78 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
