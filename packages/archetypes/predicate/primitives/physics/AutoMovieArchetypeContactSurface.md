# src/primitives/physics/AutoMovieArchetypeContactSurface.ts#AutoMovieArchetypeContactSurface.of

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`AutoMovieArchetypeContactSurface.of` forwards its arguments to `src/internal/primitives/contact/declareContactOf.ts#declareContactOf`. The public call in `src/internal/primitives/contact/declareContactGrip.ts#declareContactGrip` uses this operation directly. The grip consumer supplies its original frame, length and radius. The grip branch emits a span of that length with open turnX, while the handle branch omits the turn. contactWithOptions forwards conditional roles and material. The ledge half thickness and seat offset remain symbolic products for Geometry.

- satisfied: true
