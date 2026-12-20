# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.play

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The score binds pitches, onset times and tuning with optional instrument support and pedal contacts.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanHandling.play binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The score binds pitches, onset times and tuning with optional instrument support and pedal contacts. The public SDK test `packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.remaining.test.ts` ("handling play prepares the authored score on the instrument") calls the template on the shared fixture, which stages no instrument, with params cast past their type: a `keys` instrument on prop `piano` with 0.01 m travel and zero 60, and one note, pitch 60 at 0 s for 0.4 s, over 1 s. It checks only that a prepared motion is returned and that its end is after zero. It measures no press, key contact or timing, so the passage's promise is unmeasured.
