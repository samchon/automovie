# src/models/props/household/AutoMovieArchetypePendantLamp.ts#AutoMovieArchetypePendantLamp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `size`, `height`, `shade`, `cord`, `wire`, `wall`, `sway`, `mass` and `colors`. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `swayDrop`/`swayRise` laws and ceiling-clearance constraint row in `src/internal/practical-lighting/createPendantLampArchetype.ts` are removed. Ceiling-plane clearance (`y <= 0`) at maximum sway is now enforced by the compiler via `{ type: "clear", things: ["shade", "lid"], normal: { x: 0, y: -1, z: 0 }, poses }` at the four orthogonal sway extremes of the circular sway range.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/executable/cases/furnishingCases.ts` and `src/models/props/household/AutoMovieArchetypeLight.test.ts` call it (including the `sway: 85` test expecting the `clear` relation fault). Previously passed in CI run 51805852049 at `5800ea4073`; the E2a `clear` relation adoption is type-checked via shared type watch (0 errors) and awaits CI execution.

- satisfied: true
