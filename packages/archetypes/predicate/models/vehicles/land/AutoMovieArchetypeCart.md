# src/models/vehicles/land/AutoMovieArchetypeCart.ts#AutoMovieArchetypeCart.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `animal`, `measurements`, `kind`, `model`, `castor`, `rearCastors`, `shaft`, `spokes`, `hood`, `colors`, `carrier` and `name`. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The shopping-trolley wire panel density formula (`createShoppingTrolleyArchetype.ts`) is removed so the declared `squareNet` steel wires weigh themselves. In `src/internal/wheeled-carriages/CART_CABIN_CONSTRAINTS.ts:11-18`, the cabin bench/door row remains blocked because `declareCartCabin.ts:80-88` sizes `aheadDoor` directly from `nose = wheelbase - (turnReach + turnGap)`, so removing it causes negative box depth before `apart` can evaluate front-wheel clearance. Repair requires decoupling cabin front-wall length from `turnReach`.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Called by `src/executable/cases/cartAnimal.test.ts`, `src/executable/cases/cartCases.ts` and `src/executable/cases/cartClearance.test.ts` (including `rearCastors: "fixed"` on trolley). Type-checked via shared type watch (0 errors); awaits CI execution.

- satisfied: true

# src/models/vehicles/land/AutoMovieArchetypeCart.ts#AutoMovieArchetypeCart.harnessLines

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `animal`, `measurements`, `kind`, `model`, `castor`, `rearCastors`, `shaft`, `spokes`, `hood`, `colors`, `carrier` and `name`. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No expression in the 4 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Called by `src/models/vehicles/land/AutoMovieArchetypeCart.test.ts`, which also covers trolley `rearCastors` (`"swivel"` vs `"fixed"`). Type-checked via shared type watch (0 errors); the newly added `rearCastors` test has not been run locally and awaits CI execution.

- satisfied: true
