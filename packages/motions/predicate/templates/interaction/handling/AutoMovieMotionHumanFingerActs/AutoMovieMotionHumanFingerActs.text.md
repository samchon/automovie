# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.text

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes thumb tap sequences on a touchscreen as `handSequence` operands with per-tap approach, landed, released and lifted phases, optional held-screen custody carry/move and typing wrist reach; the last tap is decisive.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/finger-acts/fingerActsText.ts#fingerActsText`, which maps each authored tap's key, hover, times and optional held-screen frame into named phase records, `handSequence` keys via `thumbKeys`, holding custody/reach operands and `recoveredCuts`, binding them to the precompiled `THUMB_TEXT` template. The Motion compiler solves the digits, wrist and screen motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFingerActs.text: Motion template. It composes thumb tap sequences on a touchscreen as `handSequence` operands with per-tap approach, landed, released and lifted phases, optional held-screen custody carry/move and typing wrist reach; the last tap is decisive. No feature case texts on a staged screen. The public SDK test `packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.test.ts` ("finger acts text refuses taps on an unstaged touchscreen") calls the template on the shared fixture, which stages no prop, with params cast past their type: a left-thumb tap on `phone`'s `keyA` and a right-thumb tap on its `keyB`, each with 0.1 s approach, 0.05 s dwell and 0.05 s lift, and a 0.2 s settle. It checks only that the result is a failure with a non-empty finding path, not which parameter is refused. A successful tap sequence is unmeasured.
