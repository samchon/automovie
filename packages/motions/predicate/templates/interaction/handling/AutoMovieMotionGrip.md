# src/templates/interaction/handling/AutoMovieMotionGrip.ts#AutoMovieMotionGrip.closes

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`closes` is a declarative grasp builder exported under `templates/` that delegates to `src/internal/handling/grip.ts` to produce `AutoMovieMotionClosing.IGrasp` for composing into `AutoMovieMotionClosing.close` and handling/exercise/carry/shoot templates (`AutoMovieMotionHandling`, `AutoMovieMotionCarry`, `AutoMovieMotionExercise`, `AutoMovieMotionShoot`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`depth`, `spread`, `parts`, `digits`, `open`, `closed`, `later` and `opposes` are all authored inputs; `grip.closes` inspects no rig and performs no calculation.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`src/templates/interaction/handling/AutoMovieMotionGrip.test.ts` checks both hands, `opposes`, `depth`, `spread`, `parts`, `digits`, `later`, `open` and `closed` shapes through the public SDK, and `src/internal/handling/grip.bar.test.ts` and `AutoMovieMotionGrip.ball.test.ts` passed with it in CI job 161680065583 on `33a710d4480`. No manner test plays `closes`.

- satisfied: false
