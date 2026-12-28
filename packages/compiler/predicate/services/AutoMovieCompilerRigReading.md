# src/services/AutoMovieCompilerRigReading.ts#AutoMovieCompilerRigReading.install

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`AutoMovieCompilerRigReading.install` reads declared `rig` nodes directly. For other declarations, `readRig.ts` looks for an own entry in the supplied reader table before asking the optional resolver. Without either reader it returns an `unsupported` finding. `readDrawn.ts` uses an own entry in the separate offset table or gives an empty offset map. A declaration name inherited from an object prototype carries no extra meaning.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

Caching and demand are kept: one record per target, id and scope, the location left out of the key, and drawn offsets in their own lazy record (`src/internal/rig-reading/installRigReading.ts`). `AutoMovieCompilerRigReading.install` delegates directly to `installRigReading` and performs only caching, lazy drawn-offset materialization, and rig admission over registered readers; domain rig construction (cord mechanics, sheet meshing, rolling treads, cloth properties, link inertia, and forward kinematics) belongs to `@automovie/kinematics` (`AutoMovieKinematicsRigMaking`), `@automovie/physics`, and `@automovie/geometry` under their respective package contracts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

`src/services/AutoMovieCompilerRigReading.test.ts` checks explicit registration, fallback and absence for three custom names, including `toString` and `constructor`. It counts dispatches and compares readings with and without requested offsets. A separate reader returns a useful offset, a repeated rig warning and a missing measurement. The test requires the two distinct warnings in order, no offset read on a physical-only request and one read across repeated requests. `readModelDrawn.ts` supplies joint-product findings or a missing measurement warning for absent joints. The service merges the two readers' diagnostics while keeping usable links.

- satisfied: true
