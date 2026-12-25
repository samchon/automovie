# src/models/vehicles/land/AutoMovieArchetypeCarriage.ts#AutoMovieArchetypeCarriage.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `model`. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

In `src/internal/wheeled-carriages/CART_CABIN_CONSTRAINTS.ts:11-18`, a row computes from `turnReach` that bench and door fit ahead of the turning front wheels. Blocked by cabin sizing: `declareCartCabin.ts:80-88` sizes `body-left-front`/`body-right-front`'s depth `aheadDoor = long - doorWidth - behindDoor` directly from `nose = wheelbase - (turnReach + turnGap)`, so removing the row causes negative box depth before `apart` can evaluate front-wheel clearance. Repair requires decoupling cabin front-wall length from `turnReach`.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/vehicles/land/AutoMovieArchetypeCart.test.ts` calls it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. A faulty case or test expects the finding for an input it cannot honour, and each parameter is named by a test, case, input table or band. Engine packages changed after that run and were not run again.

- satisfied: true
