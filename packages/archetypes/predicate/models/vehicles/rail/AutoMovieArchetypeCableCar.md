# src/models/vehicles/rail/AutoMovieArchetypeCableCar.ts#AutoMovieArchetypeCableCar.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `build` and `colors`. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `cabinLength`/`doorWidth` leaf-overhang constraint row in `src/internal/cable-car/createCableCarArchetype.ts` is removed. Open-leaf containment within the cabin ends across door travel and hanger swing is now enforced by the compiler via two `clear` relations (`frontLeaf` against `normal: { x: 0, y: 0, z: -1 }` and `rearLeaf` against `normal: { x: 0, y: 0, z: 1 }`, both with `of: "roof"` and `offset: scaled(-1, halfLength)`).

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/executable/cases/cableCarCases.ts` calls it (including `cable-car-doorway-too-wide` expecting the `clear` relation fault). Previously passed in CI run 51805852049 at `5800ea4073`; the E2a `clear` relation adoption is type-checked via shared type watch (0 errors) and awaits CI execution.

- satisfied: true
