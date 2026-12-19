# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.chord

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares several fingertips pressing their targets together or in order as a `pressSites` operation; the Motion compiler fits the chord and digit contacts.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/hand/declareHumanPress.ts#declareHumanPress`, which maps the authored keys into contact records with the caller's timing and adds no pose, digit angle or distance calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanHand.chord: Motion primitive. It declares several fingertips pressing their targets together or in order as a `pressSites` operation; the Motion compiler fits the chord and digit contacts. The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts` ("hand chord builds one press contact per key") exercises `AutoMovieMotionHumanHand.chord` with index and middle keys for the left hand (travels 0.002 m and 0.003 m) and asserts one `pressSites` operation carrying both digit-and-travel contacts in order.
