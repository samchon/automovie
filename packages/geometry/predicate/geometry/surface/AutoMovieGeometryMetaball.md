# src/geometry/surface/AutoMovieGeometryMetaball.ts#AutoMovieGeometryMetaball.IPrepared.density

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`density` (src/geometry/surface/AutoMovieGeometryMetaball.ts:31) declares a signature only. Its name and parameters carry no action, body, body part or kind of object, and it has no constant or branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `density` (src/geometry/surface/AutoMovieGeometryMetaball.ts:31) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `density` (src/geometry/surface/AutoMovieGeometryMetaball.ts:31) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryMetaball.ts#AutoMovieGeometryMetaball.IPrepared.extract

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`extract` (src/geometry/surface/AutoMovieGeometryMetaball.ts:42) declares a signature only. Its name and parameters carry no action, body, body part or kind of object, and it has no constant or branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `extract` (src/geometry/surface/AutoMovieGeometryMetaball.ts:42) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `extract` (src/geometry/surface/AutoMovieGeometryMetaball.ts:42) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryMetaball.ts#AutoMovieGeometryMetaball.IPrepared.sample

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`sample` (src/geometry/surface/AutoMovieGeometryMetaball.ts:34) declares a signature only. Its name and parameters carry no action, body, body part or kind of object, and it has no constant or branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `sample` (src/geometry/surface/AutoMovieGeometryMetaball.ts:34) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `sample` (src/geometry/surface/AutoMovieGeometryMetaball.ts:34) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryMetaball.ts#AutoMovieGeometryMetaball.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepare`, `prepareMetaball`, `buildMeshQueryHierarchy`, `evaluateMetaball`, `sampleMetaball`, `extractMetaball`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepare` (src/geometry/surface/AutoMovieGeometryMetaball.ts:24) is decided solely by the metaball centres, radii, strengths, sampling points and extraction options.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepare`, `prepareMetaball`, `buildMeshQueryHierarchy`, `evaluateMetaball`, `sampleMetaball`, `extractMetaball`) was read in full. Method: compact cubic polynomial metaball kernel `(1 - (r/R)^2)^3` with derivative bound `-6 * strength / radius` indexed in a median BVH (`buildMeshQueryHierarchy`), refusing blank/duplicate IDs, non-finite/non-positive radii or strengths, and domain overflow with `RangeError`, and returning explicit `"budget" | "unresolved" | "singular" | "invalid-mesh" | "empty"` errors from `extract`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryMetaball.test.ts across single/blended/disjoint balls, lattice-vertex roots, stationary saddles, empty level sets, hidden gaps, budget limits and non-positive/`NaN`/overflow `RangeError` refusals.

- satisfied: true
