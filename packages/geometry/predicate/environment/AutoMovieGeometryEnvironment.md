# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.install

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `install` holds 1304 declarations (46774 lines) and was not read in full. The call path reaches `install` (src/environment/AutoMovieGeometryEnvironment.ts:8), which knows buildings: rooms, walls, doors, stairs, roofs and furniture. 290 more declarations on the path carry such knowledge, among them `installEnvironment`, `environmentFinding`, `environmentLooks`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `install` holds 1304 declarations (46774 lines) and was not read in full. 129 of 1304 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `180` (src/internal/environment-runtime/environmentLayout.ts:328), `0.5` (src/internal/environment-runtime/roomViews.ts:49), `13` (src/internal/environment-runtime/environmentInput.ts:165), `16` (src/internal/environment-runtime/environmentInput.ts:167) (377 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `install` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/environment/AutoMovieGeometryEnvironment.ts:8 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
