# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.brace

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The stance binds a set instant and a declared anticipation target and balance.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.brace binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The tests `"impact bracing keeps the front ankle fixed and draws the rear stagger in leg lengths"` and `"a brace can return to standing during preparation or in the set stance"` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.test.ts` exercise `brace` through `AutoMovieCompiler.motion.prepare`, asserting front-ankle placement, rear stagger in leg lengths, and cuts back to standing during preparation and the set stance. Both tests currently fail in `motion.prepare` with `motion.action` `kind: "service"` (`"This part needs an additional pose or material solution."`).
