# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.headbutt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the forehead headbutt through the close-strike template with its row preset and optional neck hold; the compiler solves the head drive and clinch.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.headbutt.params headbutt preset onto the authored params and forwards to playCloseStrike, computing no forehead path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.headbutt: Composes the forehead headbutt through the close-strike template with its row preset and optional neck hold; the compiler solves the head drive and clinch. The feature case `strike-row-headbutt` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` drives it at the nose bridge of a partner 0.55 m ahead and requires `launch`, `impact` and `recovered` in that order and the forehead on the nose bridge at `impact`.
