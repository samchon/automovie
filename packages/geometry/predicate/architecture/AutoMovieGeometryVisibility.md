# src/architecture/AutoMovieGeometryVisibility.ts#AutoMovieGeometryVisibility.rooms

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `rooms` holds 255 declarations (5643 lines) and was not read in full. The call path reaches `builtSpaceStatesVolume` (src/internal/built-space-volume/builtSpaceStatesVolume.ts:4), which knows buildings: rooms, walls, doors, stairs, roofs and furniture. 5 more declarations on the path carry such knowledge, among them `builtSpaceContainsPoint`, `prepareBuiltSpaceContainment`, `prepareSpaceShellContainsPoint`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `rooms` holds 255 declarations (5643 lines) and was not read in full. 36 of 255 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `180` (src/internal/scene-visibility/cameraSight.ts:13), `360` (src/internal/scene-visibility/cameraSight.ts:21), `1e-6` (src/internal/rig-reading/UNIT_TOLERANCE.ts:7), `2.2250738585072014e-308` (src/internal/binary64/MINIMUM_NORMAL_BINARY64.ts:6) (260 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `rooms` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/scene-visibility/roomVisibility.test.ts). Repair: add a test of src/architecture/AutoMovieGeometryVisibility.ts:12 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
