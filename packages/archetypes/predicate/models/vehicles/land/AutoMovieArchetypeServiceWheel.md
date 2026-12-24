# src/models/vehicles/land/AutoMovieArchetypeServiceWheel.ts#AutoMovieArchetypeServiceWheel.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The wheel is a loose body with a bore to seat and two shoulders to hold. Its tyre is declared as solid rubber, without the air inside, so its mass lies further in than a real wheel's. Repair: declare the tyre in `createWheelServiceWheel.ts` as a carcass round its air.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The rings are cut into 24 flat sides, and one corner carries the wheel on the floor. Repair: use a ring whose collider is the round surface when the engine has one; `SEGMENTS` in `createWheelServiceWheel.ts` is tagged.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The wheel service test weighs this owner's wheel and holds it equal to `createWheel`, whose own test stands it on the floor and on the hub's axle. The new checks have not run. Repair: read the test in the next CI run.

- satisfied: false
