# src/services/AutoMovieCompilerRigReading.ts#AutoMovieCompilerRigReading.install

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`AutoMovieCompilerRigReading.install` reads declared `rig` nodes directly. For other declarations, `readRig.ts` looks for an own entry in the supplied reader table before asking the optional resolver. Without either reader it returns an `unsupported` finding. `readDrawn.ts` uses an own entry in the separate offset table or gives an empty offset map. A declaration name inherited from an object prototype carries no extra meaning.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

Caching and demand are kept: one record per target, id and scope, the location left out of the key, and drawn offsets in their own lazy record (`src/services/AutoMovieCompilerRigReading.ts:68-150`). `AutoMovieCompilerRigReading.install` itself performs only caching, lazy drawn-offset materialization, and rig admission over registered readers; the default cord, sheet, rolling-tread, and garment readers delegate domain geometry and physics calculations to `@automovie/physics` (`AutoMoviePhysicsCordMechanics`, `AutoMoviePhysicsClothProperties`, `AutoMoviePhysicsGarmentSheet`, `AutoMoviePhysicsLinkInertia`) and `@automovie/geometry` (`AutoMovieGeometryCordCourseOperations`, `AutoMovieGeometrySheetMeshOperations`, `AutoMovieGeometryRollingTreadOperations`, `AutoMovieGeometryDisjointSetOperations`, `AutoMovieGeometryGarment`), and `ROUNDING = 1e-9` (dimensionless relative length tolerance, 1 nm/m) and `MIN_FREE_CORD_PIECES = 2` (at least one movable interior vertex between two fixed holds) state their origin, unit, and reason (`modelCords.ts`, `partCords.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

`src/services/AutoMovieCompilerRigReading.test.ts` checks explicit registration, fallback and absence for three custom names, including `toString` and `constructor`. It counts dispatches and compares readings with and without requested offsets. A separate reader returns a useful offset, a repeated rig warning and a missing measurement. The test requires the two distinct warnings in order, no offset read on a physical-only request and one read across repeated requests. `readModelDrawn.ts` supplies joint-product findings or a missing measurement warning for absent joints. The service merges the two readers' diagnostics while keeping usable links.

- satisfied: true
