# src/templates/interaction/handling/AutoMovieMotionHumanPropActs.ts#AutoMovieMotionHumanPropActs.pushPull

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a standing load interaction by declaring either a stationary open-palm press or a walk with the load, using custody push, handle contacts and resistance force, with decisive `press` or travel `release` events.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It chooses between `src/internal/push-pull/prepareHumanLoadPress.ts#prepareHumanLoadPress` and `src/internal/push-pull/prepareHumanLoadTravel.ts#prepareHumanLoadTravel` from `params.moves === false`; each helper emits literal phase lengths, transport/aimed reaches, handle sites, `LOAD_NEWTONS` force data and a `custodyPush` operand bound to its precompiled `LOAD_PRESS` or `LOAD_TRAVEL` declaration. The Motion compiler solves the hands, lean, pace and load travel.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanPropActs.pushPull: Motion template. It composes a standing load interaction by declaring either a stationary open-palm press or a walk with the load, using custody push, handle contacts and resistance force, with decisive `press` or travel `release` events. The concrete case `push-pull-push` in `packages/motions/src/executable/cases/pushPullCases.ts` exercises `AutoMovieMotionHumanPropActs.pushPull` through the public motion composition.
