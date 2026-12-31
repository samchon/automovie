# src/primitives/garment/AutoMovieArchetypeDressing.ts#AutoMovieArchetypeDressing.layer

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`layer` forwards to `declareLayer` in `src/internal/primitives/dressing/declareLayer.ts`, which returns a shallow copy of the authored `IAutoMovieDressing.ILayer` while preserving the concrete input layer type through its generic parameter, so an inline garment stays inline. It imports only `@automovie/interface` and performs no garment resolution, support placement or clearance check. The garment use or reference, overrides, placements, `cutFor`, `at`, fabric, clearance, stretch and color pass unchanged.

The compiler dressing provider owns resolution in `src/internal/session/dressing/readLayerGarment.ts` and `src/internal/session/dressing/prepareDressingFields.ts`; Geometry and Physics own cut placing, wear and clearance.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeDressing.ts#AutoMovieArchetypeDressing.draft

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`draft` forwards to `declareDressing` in `src/internal/primitives/dressing/declareDressing.ts`, which copies the authored wearer, stance, deviation and coverage and concatenates ordered layer groups into one `IAutoMovieDressing` with `type: "dressing"` and the supplied location. The helper imports only `@automovie/interface` and its own public input type. It adds no layer, repairs no wearer and evaluates no clearance or fit. The wearer type accepts an explicit surface, a person and a part-model through the shared interface declaration.

The compiler dressing provider owns wearer resolution and fitting in `src/internal/session/dressing/prepareDressingFields.ts`, `src/internal/session/dressing/dressingProvider.ts` and `src/internal/session/dressing/dressingCuts.ts`; Geometry cuts the garment and Physics settles it.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeDressing.ts#AutoMovieArchetypeDressing.coverage

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`coverage` forwards to `declareCoverage` in `src/internal/primitives/dressing/declareCoverage.ts`, which returns a shallow copy of the authored `IAutoMovieGarmentCoverage`. It imports only `@automovie/interface` and evaluates no region bound, standoff or uncovered area. The regions, layer lists, bounds and standoff pass unchanged.

The compiler dressing provider and graphics geometry own coverage measurement and reporting.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeDressing.ts#AutoMovieArchetypeDressing.surface

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`surface` forwards to `declareSurface` in `src/internal/primitives/dressing/declareSurface.ts`, which copies an `IAutoMovieDressingSurface` input and adds only `type: "surface"`. It imports only `@automovie/interface` and performs no vertex, normal, ring or section calculation. Positions, indices, joints, pairs, rings, frames, orientation, sections and vertex subset pass unchanged.

The compiler wearer provider owns ring and section extraction in `src/internal/session/part-model/partWearerQueries.ts` and `src/internal/session/dressing/prepareDressingWearer.ts`; Geometry measures sections and Physics carries cloth.

- satisfied: true
