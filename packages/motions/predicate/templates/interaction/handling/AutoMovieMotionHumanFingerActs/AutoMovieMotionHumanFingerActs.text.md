# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.text

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes thumb tap sequences on a touchscreen as `handSequence` operands with per-tap approach, landed, released and lifted phases, optional held-screen custody carry/move and typing wrist reach; the last tap is decisive.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/finger-acts/fingerActsText.ts#fingerActsText`, which maps each authored tap's key, hover, times and optional held-screen frame into named phase records, `handSequence` keys via `thumbKeys`, holding custody/reach operands and `recoveredCuts`, binding them to the precompiled `THUMB_TEXT` template. The Motion compiler solves the digits, wrist and screen motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanFingerActs.text` keeps its promise: Motion template. It composes thumb tap sequences on a touchscreen as `handSequence` operands with per-tap approach, landed, released and lifted phases, optional held-screen custody carry/move and typing wrist reach; the last tap is decisive. The namespace SDK cases in `packages/motions/src/executable/cases/feature/fingerFeatures.ts` (finger-turn-page-*, finger-deal-card, finger-count-money) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
