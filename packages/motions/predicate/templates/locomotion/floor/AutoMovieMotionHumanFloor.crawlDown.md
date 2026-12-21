# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crawlDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declare fixed lowering and settling phases for crawlDown.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds AutoMovieMotionHumanBase.crawlDown with quadruped posture and fixed lower, palms and optional still down phases from props.toPalms, props.settle and props.hold. Computes no palm descent heights, knee-flexion curves or ground-contact offsets.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts`. The test checks the two palm contact times, the transfer to the next action and floor support. This SDK case is unverified.
