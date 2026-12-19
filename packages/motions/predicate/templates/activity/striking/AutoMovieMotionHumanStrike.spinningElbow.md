# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.spinningElbow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the spinning rear elbow through the close-strike template with its row preset and pivot; the compiler solves the turn, elbow strike and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.spinningElbow.params spinningElbow rear preset onto the authored params and forwards to playCloseStrike, deriving no spin path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.spinningElbow` keeps its promise: Composes the spinning rear elbow through the close-strike template with its row preset and pivot; the compiler solves the turn, elbow strike and recovery. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
