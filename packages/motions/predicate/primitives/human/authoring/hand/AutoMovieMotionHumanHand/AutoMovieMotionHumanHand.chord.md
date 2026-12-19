# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.chord

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares several fingertips pressing their targets together or in order as a `pressSites` operation; the Motion compiler fits the chord and digit contacts.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/hand/declareHumanPress.ts#declareHumanPress`, which maps the authored keys into contact records with the caller's timing and adds no pose, digit angle or distance calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanHand.chord` keeps its promise: Motion primitive. It declares several fingertips pressing their targets together or in order as a `pressSites` operation; the Motion compiler fits the chord and digit contacts. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
