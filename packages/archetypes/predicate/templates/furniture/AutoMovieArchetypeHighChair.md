# src/templates/furniture/AutoMovieArchetypeHighChair.ts#AutoMovieArchetypeHighChair.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/high-chair/declareHighChairPart.ts#declareHighChairPart`. Solids, legs, contacts and the optional tray are pure declarations assembled through `assemble.ts` and its local helpers over public `AutoMovieArchetypePart`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeMatter` primitives. The authored dimensions and tray flag select declarations only; extents, leg placement, mass and faulty clearance findings are computed by `@automovie/geometry` and the compiler. Written cases `src/templates/furniture/AutoMovieArchetypeHighChair.test.ts#high chair stands on four splayed legs with a seat site` and `#high chair adds the tray surface when requested` were not executed in this review.

- satisfied: false
