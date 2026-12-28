# src/templates/interaction/handling/AutoMovieMotionGrip.ts#AutoMovieMotionGrip.closes

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`closes` is a declarative grasp builder exported under `templates/` that delegates to `src/internal/handling/grip.ts` to produce `AutoMovieMotionClosing.IGrasp` for composing into `AutoMovieMotionClosing.close` and handling/exercise/carry/shoot templates (`AutoMovieMotionHandling`, `AutoMovieMotionCarry`, `AutoMovieMotionExercise`, `AutoMovieMotionShoot`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`depth`, `spread`, `parts`, `digits`, `open`, `closed`, `later` and `opposes` are all authored inputs; `grip.closes` inspects no rig and performs no calculation.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`src/templates/interaction/handling/AutoMovieMotionGrip.test.ts` checks both hands, `opposes`, `depth`, `spread`, `parts`, `digits`, `later`, `open` and `closed` shapes through the public SDK, and `src/internal/handling/grip.bar.test.ts` passed 12/12 in CI job 161516427605. However, two cases in `src/templates/interaction/handling/AutoMovieMotionGrip.ball.test.ts` at scale 1.1 (`0.0368 m` and `0.0398 m`) remain red on `rightThumbProximal` obstruction, and no manner test directly varies `closes` parameters yet.

- satisfied: false
