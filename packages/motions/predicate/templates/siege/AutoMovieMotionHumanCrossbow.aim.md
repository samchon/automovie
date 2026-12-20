# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.aim

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes `raise` and `aimed` phases through `rangedPlay` aligning the held crossbow's `butt`-to-`rail` stock axis to the authored `goal` via `Reach.arm` while keeping the weapon carried in the shooting hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Passes authored `goal`, `raise` and `hold` directly into `sight` and `rangedPlay` with symbolic `holder` side resolution, without computing sight lines, arm IK or default presentation durations.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case `aim and shoot keep the trigger hand on the stock through recoil` in `packages/motions/src/templates/siege/AutoMovieMotionHumanCrossbow.test.ts` compiles `AutoMovieMotionHumanCrossbow.aim` through `AutoMovieCompiler` and verifies `aimed` precedes the follow-on shot while the trigger hand keeps the crossbow.
