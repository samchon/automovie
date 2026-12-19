# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held prop's carry to a destination, a `custodyPlace` at `placed` with optional via and freedom, and the hand's opening and return to `end`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/put-down/prepareHumanPutDown.ts#prepareHumanPutDown`, whose local destination builder emits literal wear, mount, rest, offset or slab declarations from the authored mark/bone/socket fields. The helper also binds the custody and phase declarations to `PUT_DOWN`; the Motion compiler computes the prop path, hand and release.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHandling.putDown: Motion template. It composes a held prop's carry to a destination, a `custodyPlace` at `placed` with optional via and freedom, and the hand's opening and return to `end`. The feature cases `handling-put-down-right` and `handling-put-down-left` in `packages/motions/src/executable/cases/feature/handlingFeatures.ts` have an average performer stand 0.3 s and pick up a side-handled carton from a table at (0, 0.8, 0.45) by the acting hand's side handle. They then set it down with that hand at the table-top mark (0.2, 0.8, 0.45), played as the chain step `putDownPlaying` gives. They require `gripClosed`, `placed` and `release` in that order, the hand's grip on the carton to stay open until `placed`, and no grip on the carton at the film's end.
