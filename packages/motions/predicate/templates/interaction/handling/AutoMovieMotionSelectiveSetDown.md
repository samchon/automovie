# src/templates/interaction/handling/AutoMovieMotionSelectiveSetDown.ts#AutoMovieMotionSelectiveSetDown.stage

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Handling.pickUp`, `FingerActs.regrasp`, a second `Handling.pickUp` and `Handling.putDown` follow each other. The grips of the parts end where the next one has taken over.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every value is a parameter of a part. The template names the moments at which control passes.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The first cube stays in the second part of the holder, and only the second one lies on its mark. The holder of the test is two arms and no hand. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false
