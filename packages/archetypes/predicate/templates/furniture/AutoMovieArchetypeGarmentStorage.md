# src/templates/furniture/AutoMovieArchetypeGarmentStorage.ts#AutoMovieArchetypeGarmentStorage.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/garment-storage/declareGarmentStoragePart.ts#declareGarmentStoragePart`. The helper maps authored hanger or rack dimensions into rods, tubes and contacts through `assemble.ts` and its local helpers over public primitives. No angle, curvature, contact offset, mass normalization or clearance check is solved locally; those remain with `@automovie/compiler` and `@automovie/geometry`. The written cases `src/templates/furniture/AutoMovieArchetypeGarmentStorage.test.ts#garment storage hanger exposes hook, shoulders and trouser bar` and `#garment storage rack carries a rail, posts and feet` were not executed in this review.

- satisfied: false
