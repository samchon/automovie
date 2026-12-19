# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.leadUppercut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the lead-hand uppercut through the punch template with its authored row preset; the compiler solves the rising arm path and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.leadUppercut.params preset onto the authored params and forwards to playPunch, computing no uppercut motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.leadUppercut: Composes the lead-hand uppercut through the punch template with its authored row preset; the compiler solves the rising arm path and recovery. The feature case `strike-row-leadUppercut` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws it at the chin of a partner 0.9 m ahead and requires `launch`, `impact` and `recovered` in that order, the left fist on the chin at `impact`, and the left elbow bent 60 to 100 degrees there, the uppercut's landing band.
