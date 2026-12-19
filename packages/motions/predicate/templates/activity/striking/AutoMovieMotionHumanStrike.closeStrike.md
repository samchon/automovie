# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.closeStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes close-range elbow, turning-fist or forehead strikes with guard holds, optional spin and trunk turn; the compiler solves the strike and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playCloseStrike, which writes literal punch-range share phases, TURN table degrees, spinning pivot count and outcome rules by target kind and feint, without computing the strike path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.closeStrike: Composes close-range elbow, turning-fist or forehead strikes with guard holds, optional spin and trunk turn; the compiler solves the strike and contact. The feature case `strike-row-closeStrike` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws a rising elbow with the lead arm (`arm: "lead"`) at the chin of a partner 0.55 m ahead and requires `launch`, `impact` and `recovered` in that order, the left elbow's point on the chin at `impact`, and that elbow folded past 120 degrees there.
