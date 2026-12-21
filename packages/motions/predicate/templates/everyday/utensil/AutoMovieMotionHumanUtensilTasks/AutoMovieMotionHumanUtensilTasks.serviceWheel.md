# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.serviceWheel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It appends a complete wheel-service sequence to a performer's chain—kneel, wrench pick-up and loosening turn, rest, jack raise, wheel take and reseat, jack lower, wrench re-pick and tightening turn, rest—with optional get-up, walk and kneel station plays.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The chain composes kneeling, pickup, tool drives, wheel placement and storage. Separate stations require authored rise and walking inputs.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Test suite `AutoMovieMotionHumanUtensilTasks.remaining.test.ts` exercises `serviceWheel`. The service case checks the ordered actions on a fresh chain, both wrench returns and the rejection of an unstaged assembly. A staged service remains unverified.
