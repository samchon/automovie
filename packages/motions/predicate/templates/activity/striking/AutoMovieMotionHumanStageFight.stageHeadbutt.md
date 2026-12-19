# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.stageHeadbutt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a staged forehead strike stopping at 0.85 of reach through Strike.closeStrike; the compiler solves the head strike and feint cutoff.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Merges literal technique headbutt and feint 0.85 overrides onto the authored params and forwards to Strike.closeStrike, without computing the forehead path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStageFight.stageHeadbutt: Composes a staged forehead strike stopping at 0.85 of reach through Strike.closeStrike; the compiler solves the head strike and feint cutoff. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStageFight.test.ts` ("stage fight row stageHeadbutt prepares its stopped-short blow") exercises `AutoMovieMotionHumanStageFight.stageHeadbutt` directly and asserts that stage fight row stageHeadbutt prepares its stopped-short blow.
