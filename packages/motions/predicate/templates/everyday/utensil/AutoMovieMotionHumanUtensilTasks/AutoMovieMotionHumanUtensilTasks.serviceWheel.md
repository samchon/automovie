# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.serviceWheel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It appends a complete wheel-service sequence to a performer's chain—kneel, wrench pick-up and loosening turn, rest, jack raise, wheel take and reseat, jack lower, wrench re-pick and tightening turn, rest—with optional get-up, walk and kneel station plays.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/workshop-actions/playHumanWheelService.ts#playHumanWheelService`, which only orders existing template plays and builds their authored parameter records from the supplied wrench, jack, wheel, stroke and station data. The chain and Motion compiler prepare every action without a calculation in this template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanUtensilTasks.serviceWheel` keeps its promise: Motion template. It appends a complete wheel-service sequence to a performer's chain—kneel, wrench pick-up and loosening turn, rest, jack raise, wheel take and reseat, jack lower, wrench re-pick and tightening turn, rest—with optional get-up, walk and kneel station plays. The namespace SDK cases in `packages/motions/src/executable/cases/feature/utensilFeatures.ts` (utensil-snip) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
