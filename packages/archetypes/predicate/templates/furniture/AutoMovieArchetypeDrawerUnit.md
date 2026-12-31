# src/templates/furniture/AutoMovieArchetypeDrawerUnit.ts#AutoMovieArchetypeDrawerUnit.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/drawer-unit/declareDrawerUnitPart.ts#declareDrawerUnitPart`, which composes boxes, pads and slide joints through `assemble.ts` and its local helpers over public `AutoMovieArchetypePart` and `AutoMovieArchetypeContact` primitives. The authored bay count and travel map into named members and a symbolic follower coupling; clamping, travel validation, extents, mass and finding order are left to `@automovie/compiler` and `@automovie/geometry`. Written cases `src/templates/furniture/AutoMovieArchetypeDrawerUnit.test.ts#drawer unit builds three chest bays with independent pulls` and `#drawer unit switches to the filing cabinet envelope` were not executed in this review.

- satisfied: false
