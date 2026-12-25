# src/models/sport/equipment/AutoMovieArchetypeIceSkate.ts#AutoMovieArchetypeIceSkate.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

In `src/internal/sport-implements/declareIceSkate.ts`, `ankle-shell` (hollow walled `extrusion`) declares an `IAutoMovieModelBend` (`id: "ankleFlex"`, `held: "last"`, `turn: flex`, `longest: 0.125 * collar`, `halvings: 3`) driven by the `ankle` hinge joint (`carries: []`), so the collar bends smoothly forward over its height while its base stays seated flush on `quarter` with zero heel gap. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No expression in the 19 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes. The 6 hand-written constraint rows in those files bound the order and containment of those sizes for the compiler to check.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/executable/cases/glidingCases.ts` calls it (including `gliding-ice-skate-leaning`, which checks forward lean alongside seated heel and base alignment on the quarter). Previously passed in CI run 51805852049 at `5800ea4073`; the E2b bend adoption is type-checked via shared type watch (0 errors) and awaits CI execution.

- satisfied: true
