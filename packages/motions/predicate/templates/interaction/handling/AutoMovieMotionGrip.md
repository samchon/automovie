# src/templates/interaction/handling/AutoMovieMotionGrip.ts#AutoMovieMotionGrip.closes

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`closes` is a declarative grasp builder exported under `templates/` that delegates to `src/internal/handling/grip.ts` to produce `AutoMovieMotionClosing.IGrasp` for composing into `AutoMovieMotionClosing.close` and handling/exercise/carry/shoot templates (`AutoMovieMotionHandling`, `AutoMovieMotionCarry`, `AutoMovieMotionExercise`, `AutoMovieMotionShoot`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`depth`, `spread`, `parts`, `digits`, `open`, `closed`, `later` and `opposes` are all authored inputs; `grip.closes` inspects no rig and performs no calculation.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`src/templates/interaction/handling/AutoMovieMotionGrip.test.ts` checks both hands, `opposes`, `depth`, `spread`, `parts`, `digits`, `later`, `open` and `closed` shapes through the public SDK, and `src/internal/handling/grip.bar.test.ts` and `AutoMovieMotionGrip.ball.test.ts` passed with it in CI job 161700063547 on `b21a7ccde6f`. The case "a manner changes when one grip closes and keeps the selected finger shape on both hands" of `AutoMovieMotionGrip.test.ts` plays `closes` under a manner with two seeds and two table rows (`fafbd5cb5cc`) and passed in the owner's local run on `42342e3fe93` with the case added, which is not a CI run.

- satisfied: true
