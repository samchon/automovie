# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.IMeshContact.instantiate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`instantiate` (src/skinning/AutoMovieGeometryImplicitSkinning.ts:201) declares a signature only. Its name and parameters carry no action, body, body part or kind of object, and it has no constant or branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `instantiate` (src/skinning/AutoMovieGeometryImplicitSkinning.ts:201) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `instantiate` (src/skinning/AutoMovieGeometryImplicitSkinning.ts:201) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.IMeshContact.instantiatePositions

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`instantiatePositions` (src/skinning/AutoMovieGeometryImplicitSkinning.ts:204) declares a signature only. Its name and parameters carry no action, body, body part or kind of object, and it has no constant or branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `instantiatePositions` (src/skinning/AutoMovieGeometryImplicitSkinning.ts:204) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `instantiatePositions` (src/skinning/AutoMovieGeometryImplicitSkinning.ts:204) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.IMeshPlacement.project

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`project` (src/skinning/AutoMovieGeometryImplicitSkinning.ts:229) declares a signature only. Its name and parameters carry no action, body, body part or kind of object, and it has no constant or branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `project` (src/skinning/AutoMovieGeometryImplicitSkinning.ts:229) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `project` (src/skinning/AutoMovieGeometryImplicitSkinning.ts:229) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.IMeshPlacement.skin

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`skin` (src/skinning/AutoMovieGeometryImplicitSkinning.ts:218) declares a signature only. Its name and parameters carry no action, body, body part or kind of object, and it has no constant or branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `skin` (src/skinning/AutoMovieGeometryImplicitSkinning.ts:218) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `skin` (src/skinning/AutoMovieGeometryImplicitSkinning.ts:218) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.bakeInBetweens

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`bakeInBetweens`, `bakeImplicitInBetweens`, `bakeImplicitInBetweensBatch`, `buildInterval`, `deviation`, `onsetKinkError`, `magnitude`, `magnitudeAt`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `bakeInBetweens` (src/skinning/AutoMovieGeometryImplicitSkinning.ts:289) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`bakeInBetweens`, `bakeImplicitInBetweens`, `bakeImplicitInBetweensBatch` and helpers, `hypotBinary64`) was read in full. Method: adaptive greedy bisection of sparse displacement curves over `[from, to]` evaluating quarter points (`0.25`, `0.5`, `0.75`) plus piecewise-linear onset-kink secant error (`0.875 = 7/8` midpoint of the final inactive quarter) until every interval error is `<= tolerance` or `limit` samples are kept (`bakeImplicitInBetweens.ts` / `bakeImplicitInBetweensBatch.ts`). Throws on non-increasing or non-finite `[from, to]`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/skinning/AutoMovieGeometryImplicitSkinning.test.ts, 'partitions ranges and bakes adaptive in-betweens individually and in lockstep batches', calls `bakeInBetweens` through the public namespace across scales `1e-2`, `1`, `1e2` on linear and kinked displacements, checks `limit` cap, and verifies thrown refusal on reversed, equal, `NaN`, and infinite ranges.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.bakeInBetweensBatch

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`bakeInBetweensBatch`, `bakeImplicitInBetweensBatch`, `buildInterval`, `deviation`, `onsetKinkError`, `magnitude`, `magnitudeAt`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `bakeInBetweensBatch` (src/skinning/AutoMovieGeometryImplicitSkinning.ts:307) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`bakeInBetweensBatch`, `bakeImplicitInBetweensBatch` and helpers, `hypotBinary64`) was read in full. Method: lockstep-wave adaptive greedy bisection over multiple independent angle domains with quarter-point (`0.25`, `0.5`, `0.75`) linear chord error and onset-kink secant error (`0.875`), bit-identical to independent per-spec baking. Returns `[]` for empty `specs`, stops at `limit` samples, and throws on non-increasing or non-finite `[from, to]`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/skinning/AutoMovieGeometryImplicitSkinning.test.ts, 'partitions ranges and bakes adaptive in-betweens individually and in lockstep batches', calls `bakeInBetweensBatch` through the public namespace across scales `1e-2`, `1`, `1e2`, verifies bit-identical parity with `bakeInBetweens`, `limit: 2` endpoint-only stop, and empty-spec `[]` return.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.fitRegion

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`fitImplicitRegion`, `fitHermiteField`, `solveFlatDenseSystem`, `centreSpacing`, `spreadCap`, `hypotBinary64`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`fitImplicitRegion`, `fitHermiteField`, `solveFlatDenseSystem`) was read in full. Method: compactly supported cubic Hermite RBF (`phi(r) = r^3`, `4m x 4m` dense system, `@reference` Vaillant et al. 2013 section 4.1 & eq. 1) with deterministic farthest-point sampling (`4 * n * eps` and `16 * eps` tie guards) and joint-end culling/capping at `CULL = 0.05`. Returns `null` when fewer than `4` vertices remain or the fit is singular.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/skinning/AutoMovieGeometryImplicitSkinning.test.ts verifies `fitRegion` through the public namespace across scales `0.1`, `1` for both closed and segment-carried regions plus `null` refusal for `< 4` vertices.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.partitionRange

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`partitionRange`, `partitionImplicitRange`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `partitionRange` (src/skinning/AutoMovieGeometryImplicitSkinning.ts:188) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`partitionRange`, `partitionImplicitRange`) was read in full. Method: balanced contiguous partitioning; an empty count gives no range. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/skinning/AutoMovieGeometryImplicitSkinning.test.ts, 'partitions ranges and bakes adaptive in-betweens individually and in lockstep batches', calls `partitionRange` through the public namespace on empty (`count = 0 -> []`), sub-grain (`count < minGrain`), and multi-slice counts.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.prepareContact

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareImplicitContact`, `prepareImplicitRegions`, `prepareImplicitRegionIndex`, `clusterRegionMembers`, `holdImplicitOrientation`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareImplicitContact`, `prepareImplicitRegions`, `prepareImplicitRegionIndex`) was read in full. Method: implicit skinning crease Newton march (`@reference` Vaillant et al. 2013 sections 3-5, FCL k-DOP overlap gating) with `CONVERGED = 1e-6` m step cutoff, `CLUSTER_LIMIT = 32` leaf clustering and face-orientation preservation; throws on negative/`NaN`/non-finite clearance or invalid region pairs, and leaves uninvaded vertices unmoved (`vertices.length === 0`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/skinning/AutoMovieGeometryImplicitSkinning.test.ts verifies `prepareContact` through the public namespace across scales `0.1`, `1`, showing zero shift at rest, finite separation on overlapping regions, and refusal on `NaN` clearance.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.prepareMeshContact

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareMeshContact`, `prepareImplicitRegions`, `prepareSkinEvaluation`, `prepareSkinStrain`, `prepareSkinOffsets`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareMeshContact`, `prepareImplicitRegions`, `prepareSkinEvaluation`) was read in full. Method: upfront output-domain selection (`@reference` ozz-animation `SkinningJob::Run`) pairing LBS/DQS affine skinning, optional strain reconstruction and Vaillant et al. (2013) HRBF contact projection for sparse draw deltas (`instantiate`) or full CPU placement (`instantiatePositions`); throws when mesh lacks skin, contact/strain or carrier bone.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/skinning/AutoMovieGeometryImplicitSkinning.test.ts verifies `prepareMeshContact` through the public namespace across scales `0.1`, `1` with shared region index on both `instantiate()` and `instantiatePositions()`, plus unskinned/no-contact refusal.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.prepareRegionIndex

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareImplicitRegionIndex`, `collectImplicitMembers`, `prepareImplicitGrid`, `prepareRegionSurface`, `weldImplicitRegionVertices`, `searchShortestPaths`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareImplicitRegionIndex`, `prepareImplicitGrid`, `searchShortestPaths`) was read in full. Method: lazy pair-independent mesh region indexing with default `DRAWN_DEVIATION = 0.001` m grid sampling and bounded multi-source welded-mesh Dijkstra geodesics (`@reference` SciPy `csgraph._shortest_path`); throws when `deviation` is nonpositive, `NaN` or non-finite.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/skinning/AutoMovieGeometryImplicitSkinning.test.ts verifies `prepareRegionIndex` through the public namespace across scales `0.1`, `1`, confirming member lists, shared use in `prepareMeshContact` and refusal on infinite deviation.

- satisfied: true
