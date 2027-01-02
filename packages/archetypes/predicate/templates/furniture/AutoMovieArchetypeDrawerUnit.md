# src/templates/furniture/AutoMovieArchetypeDrawerUnit.ts#AutoMovieArchetypeDrawerUnit.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeDrawerUnit.part` delegates once to `src/internal/templates/drawer-unit/declareDrawerUnitPart.ts#declareDrawerUnitPart`. That helper imports only `@automovie/interface`, the public type `AutoMovieArchetypeDrawerUnit.IPartParams`, and the public template `AutoMovieArchetypeStorage`; it calls no legacy model and no other builder's private helper. Authored chest or filing-cabinet inputs pass unchanged into `AutoMovieArchetypeStorage.part` with `kind` defaulting to `chest`. Drawer travel, slides, pulls, mass allocation and findings remain owned by the Storage template and by `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics`.

Slide length uses the stated value or the authored travel without a local clamp, with the existing constraints enforcing fit; `src/internal/templates/storage/declareStoragePart.ts` has no host `Math` calls.

- satisfied: true
