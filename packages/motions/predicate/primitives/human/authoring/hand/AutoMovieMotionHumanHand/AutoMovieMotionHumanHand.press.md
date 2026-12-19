# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.press

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares one fingertip pressing a target with a travel and optional drive; the Motion compiler solves the digit stroke and optional target articulation.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/hand/declareHumanPress.ts#declareHumanPress` with one key entry; that helper only wraps the given digit, target, travel and drive into a `pressSites` contact list with the supplied instants.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanHand.press: Motion primitive. It declares one fingertip pressing a target with a travel and optional drive; the Motion compiler solves the digit stroke and optional target articulation. The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts` ("hand press builds one press contact with its touch, hold and rest") exercises `AutoMovieMotionHumanHand.press` with a right-hand index target, travel 0.004 m, and start/press/hold/end instants, asserting one `pressSites` operation whose contact keeps digit `index`, travel `0.004`, `touch: "start"`, `time: "press"`, `hold: "hold"` and `rest: "end"`.
