# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.harp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The passage names an open-string instrument and leaves physical fingering to kinematics.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanHandling.harp binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The passage names an open-string instrument and leaves physical fingering to kinematics. The public SDK test `packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.remaining.test.ts` ("handling harp prepares the authored passage on the harp") calls the template on the shared fixture, which stages no harp, with params cast past their type: prop `harp` and one note, pitch 69 at 0 s for 0.4 s, over 1 s. It checks only that a prepared motion is returned and that its end is after zero. It measures no pluck, string contact or timing, so the passage's promise is unmeasured.
