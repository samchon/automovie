# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.headbutt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the forehead headbutt through the close-strike template with its row preset and optional neck hold; the compiler solves the head drive and clinch.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.headbutt.params headbutt preset onto the authored params and forwards to playCloseStrike, computing no forehead path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.headbutt` keeps its promise: Composes the forehead headbutt through the close-strike template with its row preset and optional neck hold; the compiler solves the head drive and clinch. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
