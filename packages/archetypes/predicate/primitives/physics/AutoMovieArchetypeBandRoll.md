# src/primitives/physics/AutoMovieArchetypeBandRoll.ts#AutoMovieArchetypeBandRoll.of

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`of` delegates to `src/internal/primitives/band-roll/declareBandRollOf.ts#declareBandRollOf`, returning the authored bindable `IAutoMoviePartBand` unchanged. The `at` and `axis` references, coaxial gap and angle bounds, symbolic or port-referenced radius, axial interval, material and optional `when` condition pass through without defaults, radius derivation or coaxial checks. `packages/geometry/src/internal/part-model/validatePartBand.ts` resolves and validates the band against the served hinge joint and ports, and `packages/compiler` binds and publishes the rolling band. The public file imports only `@automovie/interface` and its own helper.

- satisfied: true
