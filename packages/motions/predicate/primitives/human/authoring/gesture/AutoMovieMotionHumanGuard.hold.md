# src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.hold

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Bind the requested glove or both gloves to live targets. The elbow follows its own pole when supplied. The other arm remains available when only one hand guards.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGuard.hold binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGuard.hold raises both gloves, or one, to the guard by `ready` and holds them there until `end`. Two public SDK tests in `packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.test.ts` play it over the entered stand, on the `m-average` and `f-small` bodies. The clock is a 0.5 s raise, then 0.5 s held from `set`, and `ready` is `set`.

- "hold raises the stated gloves to the guard by the ready instant and keeps them there, leaving the other hand, for any body": the test plays four cases:
  - both hands with a left lead;
  - the lead hand of a right lead, which is the right hand;
  - the rear hand of a right lead, which is the left hand;
  - the left hand named by side.

  In each case, every stated hand joint travels at least `AutoMovieCoreFilmTolerance.SITE` by `set` and stays within `SITE` from `set` to the film's end. The other hand stays within `SITE` for the whole film. The bounds every motion keeps and the same poses from two plays are required too.
- "hold carries a boxing glove nearer the head than a kickboxing glove, for any body": at `set`, the left hand joint of a boxing guard lies nearer the head joint than that of a kickboxing guard.

The style test passes. The hold test fails at HEAD on 5 of its 8 cases. In each, the forearm passes 10.0 to 12.7 mm into the spine at 0.17 to 0.21 s of the raise, against a 10 mm limit (#5414). Every travel promise holds in all 8 cases.

The tests do not measure where the gloves stand at the guard (height, reach or width), how the gloves ride the head while it moves, or a hold with no lead stated.
