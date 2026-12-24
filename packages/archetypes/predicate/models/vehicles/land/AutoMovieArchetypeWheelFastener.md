# src/models/vehicles/land/AutoMovieArchetypeWheelFastener.ts#AutoMovieArchetypeWheelFastener.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

This is a central lock: one hex on a flange that holds the wheel by itself. It turns in place. A real one has a thread and moves along the axle while it turns. Repair: give the fastener in `createWheelServiceFastener.ts` a slider that follows `turn` by the thread's pitch, once a pitch is an input.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Stem, flange and hex are inputs, and the six sides are what a hex is. The draw reports a flange that does not cover the bore or leaves the seat.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The wheel service test weighs this owner's fastener, turns its hex and reports a flange as narrow as the bore. The weight has not been read in a run. Repair: read the test in the next CI run.

- satisfied: false
