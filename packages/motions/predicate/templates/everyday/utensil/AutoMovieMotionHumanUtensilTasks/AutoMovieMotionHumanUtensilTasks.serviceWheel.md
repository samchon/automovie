# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.serviceWheel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It appends a complete wheel-service sequence to a performer's chain—kneel, wrench pick-up and loosening turn, rest, jack raise, wheel take and reseat, jack lower, wrench re-pick and tightening turn, rest—with optional get-up, walk and kneel station plays.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/workshop-actions/playHumanWheelService.ts#playHumanWheelService`, which only orders existing template plays and builds their authored parameter records from the supplied wrench, jack, wheel, stroke and station data. The chain and Motion compiler prepare every action without a calculation in this template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.serviceWheel: Motion template. It appends a complete wheel-service sequence to a performer's chain—kneel, wrench pick-up and loosening turn, rest, jack raise, wheel take and reseat, jack lower, wrench re-pick and tightening turn, rest—with optional get-up, walk and kneel station plays. The public SDK test `packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.remaining.test.ts` ("utensil serviceWheel appends the complete wheel service sequence to a chain") calls `AutoMovieMotionHumanUtensilTasks.serviceWheel` on an empty chain for `a`, its props cast past the type, and asserts only that the returned chain is a different object whose serialized node is longer than the input's. It does not read which actions are appended, their order or any motion, and no case plays the service, so the sequence and its motion are unmeasured.
