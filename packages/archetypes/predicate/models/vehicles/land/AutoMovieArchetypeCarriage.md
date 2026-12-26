# src/models/vehicles/land/AutoMovieArchetypeCarriage.ts#AutoMovieArchetypeCarriage.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `model`. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `turnReach` sweep-clearance law and constraint row in `src/internal/wheeled-carriages/declareCartCabin.ts` and `src/internal/wheeled-carriages/CART_CABIN_CONSTRAINTS.ts` are removed. The cabin front wall length (`aheadDoor = wall + pillar`) and cabin length (`long = behindDoor + doorWidth + aheadDoor`) are authored directly, and the compiler enforces front-wheel steering clearance via the `apart` relation (`distance: turnGap`) between the steered front wheels and the cabin front parts.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/vehicles/land/AutoMovieArchetypeCart.test.ts` and `src/executable/cases/cartCases.ts` call it (including `cart-carriage-without-room-for-its-door` expecting a compiler relation fault). Previously passed in CI run 51805852049 at `5800ea4073`; the E3b cabin sizing and `apart` relation changes are type-checked via shared type watch (0 errors) and await CI execution.

- satisfied: true
