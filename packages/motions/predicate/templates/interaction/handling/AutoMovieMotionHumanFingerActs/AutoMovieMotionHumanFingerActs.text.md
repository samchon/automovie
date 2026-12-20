# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.text

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Each thumb follows its ordered pad contacts, releases and authored hover frames. A held screen can move while the other wrist tracks its surface.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanFingerActs.text binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Each thumb follows its ordered pad contacts, releases and authored hover frames. A held screen can move while the other wrist tracks its surface. The public SDK test `packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.test.ts` ("finger acts text refuses taps on an unstaged touchscreen") calls the template on the shared fixture, which stages no prop, with params cast past their type: a left-thumb tap on `phone`'s `keyA` and a right-thumb tap on its `keyB`, each with 0.1 s approach, 0.05 s dwell and 0.05 s lift, and a 0.2 s settle. It checks only that the result is a failure with a non-empty finding path, not which parameter is refused. A successful tap sequence is unmeasured.
