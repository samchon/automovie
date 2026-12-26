# src/services/AutoMovieCompilerRigReading.ts#AutoMovieCompilerRigReading.install

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`AutoMovieCompilerRigReading.install` (`src/services/AutoMovieCompilerRigReading.ts`) and its call path (`readRig.ts`, `readDeclaredRig.ts`, `readDrawn.ts`, `layDrawn.ts`, `admitMade.ts`) know only declared `rig` nodes and dispatch every other declaration kind through caller-registered `readers`, `resolveReader`, and `drawn` maps. No subject table (`RIG_READERS`), figure/dressing/garment reader, or wheel/tread helper is imported or referenced on the service call path; owner-registered dispatch and refusal of unregistered kinds are verified in `src/services/AutoMovieCompilerRigReading.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

Caching and demand are kept: one record per target, id and scope, the location left out of the key, and drawn offsets in their own lazy record (`src/services/AutoMovieCompilerRigReading.ts:68-150`). `AutoMovieCompilerRigReading.install` itself performs only caching, lazy drawn-offset materialization, and rig admission over registered readers; the default cord, sheet, rolling-tread, and garment readers delegate domain geometry and physics calculations to `@automovie/physics` (`AutoMoviePhysicsCordMechanics`, `AutoMoviePhysicsClothProperties`, `AutoMoviePhysicsGarmentSheet`, `AutoMoviePhysicsLinkInertia`) and `@automovie/geometry` (`AutoMovieGeometryCordCourseOperations`, `AutoMovieGeometrySheetMeshOperations`, `AutoMovieGeometryRollingTreadOperations`, `AutoMovieGeometryDisjointSetOperations`, `AutoMovieGeometryGarment`), and `ROUNDING = 1e-9` (dimensionless relative length tolerance, 1 nm/m) and `MIN_FREE_CORD_PIECES = 2` (at least one movable interior vertex between two fixed holds) state their origin, unit, and reason (`modelCords.ts`, `partCords.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

`src/internal/rig-reading/readDrawn.ts` now propagates joint-product findings (or emits a `missing` warning) when `joints === null` instead of returning silent empty success. All 19 tests of `src/services/AutoMovieCompilerRigReading.test.ts` (19/19 PASS locally with `--maxWorkers=1`) cover findings, reuse, lazy drawing through the public session, direct edit-versus-fresh-session equivalence for model, figure, garment and dressing rigs, and broken-joints drawn findings.

- satisfied: true
