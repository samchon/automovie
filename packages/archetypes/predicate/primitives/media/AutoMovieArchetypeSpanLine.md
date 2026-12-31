# src/primitives/media/AutoMovieArchetypeSpanLine.ts#AutoMovieArchetypeSpanLine.taut

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`taut` delegates to `src/internal/primitives/span-line/declareSpanLineTaut.ts#declareSpanLineTaut`, which returns the authored routed line declaration without a slack length or hanging stretch list. The ends, guides, section, appearance, matter and tension references pass unchanged into the assembly line map accepted by the compiler. Routing, shortest-path guides, pose reevaluation and any line dynamics are owned by `@automovie/geometry` and `@automovie/physics`, not by this builder, which performs no calculation and holds no state.

- satisfied: true

# src/primitives/media/AutoMovieArchetypeSpanLine.ts#AutoMovieArchetypeSpanLine.hanging

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`hanging` delegates to `src/internal/primitives/span-line/declareSpanLineHanging.ts#declareSpanLineHanging`, which passes the authored `length`, `hangs` and all common line fields through unchanged. It computes no catenary, sag or slack; the compiler's part-model line path in `@automovie/geometry` evaluates the route and hanging curve, and `@automovie/physics` owns any simulated line matter.

- satisfied: true
