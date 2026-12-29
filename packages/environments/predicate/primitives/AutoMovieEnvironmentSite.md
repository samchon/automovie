# src/primitives/AutoMovieEnvironmentSite.ts#AutoMovieEnvironmentSite.placement

## @evidence .agents/skills/contracts/clauses.md#api-composition

`placement` calls only `src/internal/primitives/declareSpacePlacement.ts`. It wraps a raw part or part-model reference as a use with `src/internal/primitives/asPartUse.ts`, keeps an existing use, and copies `name`, `frame` and an optional `location`. It solves no position. The catalog case places one block and varies `location`, and `src/executable/cases/movedDeclarations.test.ts` checks that name and frame stay as stated.

Missing proof: no case passes a part-model reference or an existing use through this function, varies `name` or `frame` in a controlled pair, or sends a faulty reference through it to read the compiler's finding. Cause: the catalog varies optional inputs only and its base uses a raw part. Owner: Environments tests. Repair: add those three source forms and one missing reference through this function.

- satisfied: false

# src/primitives/AutoMovieEnvironmentSite.ts#AutoMovieEnvironmentSite.opening

## @evidence .agents/skills/contracts/clauses.md#api-composition

`opening` calls only `src/internal/primitives/declareSpaceOpening.ts`. A stated `cut` passes as written, `width` and `height` become `{ type: "rectangle" }` without any vertex computed here, and `path`, `mount`, `controls`, `passage` and `location` pass through. The catalog case varies `passage`, `location`, `width`, `height` and `cut`, and `src/internal/test/catalogCoverage.test.ts` shows a bad signed cut reported while the neighbouring doorway stands.

Missing proof: the required `mount`, `controls` and `path` are never varied through this function, and no case passes an existing use or a part-model reference as the filling. Owner: Environments tests. Repair: vary the mounting port and governing controls on a part that publishes two of each, retarget `path` to a second bare opening, and repeat with both other source forms.

- satisfied: false

# src/primitives/AutoMovieEnvironmentSite.ts#AutoMovieEnvironmentSite.terrain

## @evidence .agents/skills/contracts/clauses.md#api-composition

`terrain` calls only `src/internal/primitives/declareTerrainSpace.ts`, which builds one environment layout whose first entry is the stated terrain, followed by the extra entries. The `"terrain"` and `"<id>-layout"` defaults are names derived from the caller's identifier, not from a room type or product, and `seed`, `places`, `openings` and `children` pass through. The catalog case varies `terrainId`, `layoutId`, `seed`, `entries`, `places`, `openings`, `children` and `location`, and `src/templates/ground/AutoMovieEnvironmentGround.test.ts` compares its seeded planting with the Ground template.

Missing proof: the required `terrain` and `id` are not varied through this function, and no faulty terrain or colliding `terrainId` is passed through it to read the compiler's finding. Owner: Environments tests. Repair: vary the terrain extent through this function and add one collision between `terrainId` and an extra entry.

- satisfied: false

# src/primitives/AutoMovieEnvironmentSite.ts#AutoMovieEnvironmentSite.passage

## @evidence .agents/skills/contracts/clauses.md#api-composition

`passage` calls `src/internal/primitives/declarePassageSpace.ts`, which turns each named passage into a `connect` entry through the public `AutoMovieEnvironmentFeature.passage` and places those after the extra entries. It routes and fits nothing itself. The catalog case varies its optional layout, placement and opening inputs.

Defect: the public primitive it calls builds its finish through `finishOf`, the implementation behind `AutoMovieEnvironmentFeature.finish`. The clause rejects private calls at any depth, so this function fails with `Feature.passage`. Owner: Environments. Repair: repair the finish call in `src/internal/primitives/declareEnvironmentPassage.ts`, then recheck this function with its passage entries.

- satisfied: false
