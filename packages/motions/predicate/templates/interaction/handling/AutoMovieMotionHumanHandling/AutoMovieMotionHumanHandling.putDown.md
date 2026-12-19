# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held prop's carry to a destination, a `custodyPlace` at `placed` with optional via and freedom, and the hand's opening and return to `end`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/put-down/prepareHumanPutDown.ts#prepareHumanPutDown`, whose local destination builder emits literal wear, mount, rest, offset or slab declarations from the authored mark/bone/socket fields. The helper also binds the custody and phase declarations to `PUT_DOWN`; the Motion compiler computes the prop path, hand and release.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHandling.putDown: Motion template. It composes a held prop's carry to a destination, a `custodyPlace` at `placed` with optional via and freedom, and the hand's opening and return to `end`. The public SDK test `packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.remaining.test.ts` ("handling putDownCuts returns a fresh put-down cut table") exercises `AutoMovieMotionHumanHandling.putDown` directly and asserts that handling putDownCuts returns a fresh put-down cut table.
