# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.closeStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes close-range elbow, turning-fist or forehead strikes with guard holds, optional spin and trunk turn; the compiler solves the strike and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playCloseStrike, which writes literal punch-range share phases, TURN table degrees, spinning pivot count and outcome rules by target kind and feint, without computing the strike path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.closeStrike` keeps its promise: Composes close-range elbow, turning-fist or forehead strikes with guard holds, optional spin and trunk turn; the compiler solves the strike and contact. The SDK cases in `packages/motions/src/executable/cases/feature/stageFightFeatures.ts` (stageFightFeatures) exercise this declaration through the compiled template paths that use it, including the shared motion bounds of joint limits, clearance, continuity and determinism.
