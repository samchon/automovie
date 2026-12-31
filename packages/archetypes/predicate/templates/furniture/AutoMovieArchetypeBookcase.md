# src/templates/furniture/AutoMovieArchetypeBookcase.ts#AutoMovieArchetypeBookcase.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/bookcase/part-templates/furniture/declareBookcasePart.ts#declareBookcasePart`, which delegates directly to public `AutoMovieArchetypeStorage.part({ ...params, kind: "bookcase" })` without cycles or private cross-builder imports. Authored sizes, shelf count, mass and caller `drawings` pass unchanged; evaluation of expressions, geometry, placement, mass, detail finishes and findings remains owned by `@automovie/geometry` and `@automovie/compiler`.

Unresolved path: `src/internal/templates/storage/declareStoragePart.ts:418` computes a door travel with host `Math.min`; owner: Archetypes templates; repair: replace with symbolic declarations or public primitives and re-review.

- satisfied: false
