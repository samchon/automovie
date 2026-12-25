# src/operations/AutoMovieFilmOperations.ts#AutoMovieFilmOperations.install

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call path keeps a film-owned table of subject families: `src/internal/binding/IBinding.ts:33` (`"human" | "skin" | ...`) and `DRAWN` in `src/internal/binding/projectStaging.ts:14`, which `projectStaging.ts:65` reads. A new drawable family needs a code change. Repair: take the drawable families from the declaration registry that `install` receives.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

The path has constants without origin: `QUATERNION_NLERP_DOT_THRESHOLD = 0.9995` (`src/internal/camera/preparePlacement.ts:38`), `PERIOD = 1 / 24` (`src/internal/attention/measureStagedAttention.ts:29`), the `1e-12` antipode limits (`src/internal/camera/blendAround.ts:40` and `:108`), and the sound constants listed under `renderProductionSound`. Repair: state each constant's origin, unit and range, and what the function returns at it. The install path was not read exhaustively, so more may remain.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`install` is reached by compiler, host and render tests through `compiler.film`, but no test is shown to vary unrelated rigs, shapes and axes through it. Repair: add an SDK test that compiles films over two unrelated rigs and layouts and states, for each shot without a value, why nothing exists to give.

- satisfied: false
