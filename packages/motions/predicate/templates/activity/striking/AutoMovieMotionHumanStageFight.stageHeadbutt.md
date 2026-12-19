# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.stageHeadbutt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a staged forehead strike stopping at 0.85 of reach through Strike.closeStrike; the compiler solves the head strike and feint cutoff.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Merges literal technique headbutt and feint 0.85 overrides onto the authored params and forwards to Strike.closeStrike, without computing the forehead path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStageFight.stageHeadbutt: Composes a staged forehead strike stopping at 0.85 of reach through Strike.closeStrike; the compiler solves the head strike and feint cutoff. The feature case `stagefight-stage-headbutt` in `packages/motions/src/executable/cases/feature/stageFightFeatures.ts` drives it at the nose bridge of a partner 0.52 m ahead and requires the forehead to stay more than the site tolerance from the nose bridge from `launch` to `recovered`, so the headbutt stops short; the contract fixes the stop as a 0.85 share of the delivery the compiler solves, not as a distance, so the case asserts only that the forehead never touches.
