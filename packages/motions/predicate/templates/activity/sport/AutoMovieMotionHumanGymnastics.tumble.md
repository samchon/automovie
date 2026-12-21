# src/templates/activity/sport/AutoMovieMotionHumanGymnastics.ts#AutoMovieMotionHumanGymnastics.tumble

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The contact course follows authored posture beats. Cartwheels transfer through successive palms and feet, while a vault crosses two flight intervals separated by paired palm support.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanGymnastics.tumble binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Five passing tests in `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanGymnastics.tumble.test.ts` (`describe("AutoMovieMotionHumanGymnastics tumble")`) exercise `AutoMovieMotionHumanGymnastics.tumble` through `AutoMovieCompiler.motion.prepare`:

- ``a ${kind} bears the palms and soles in its cue order and flies only where authored`` for `cartwheel`, `roundOff`, `frontHandspring`, and `handspringVault` verifies the decisive cue, total duration, left and right palm support windows, sole takeoff and landing windows, and airborne flight windows with no contacts.
- `"refuses a zero-length beat through the compiler"` verifies that a `kick` beat with `seconds: 0` is refused by `AutoMovieCompiler.motion.prepare`.
