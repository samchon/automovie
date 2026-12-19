# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.text

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes thumb tap sequences on a touchscreen as `handSequence` operands with per-tap approach, landed, released and lifted phases, optional held-screen custody carry/move and typing wrist reach; the last tap is decisive.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/finger-acts/fingerActsText.ts#fingerActsText`, which maps each authored tap's key, hover, times and optional held-screen frame into named phase records, `handSequence` keys via `thumbKeys`, holding custody/reach operands and `recoveredCuts`, binding them to the precompiled `THUMB_TEXT` template. The Motion compiler solves the digits, wrist and screen motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFingerActs.text: Motion template. It composes thumb tap sequences on a touchscreen as `handSequence` operands with per-tap approach, landed, released and lifted phases, optional held-screen custody carry/move and typing wrist reach; the last tap is decisive. The public SDK test `packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.test.ts` ("finger acts text refuses taps on an unstaged touchscreen") exercises `AutoMovieMotionHumanFingerActs.text` directly and asserts that finger acts text refuses taps on an unstaged touchscreen.
