# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.stageHeadbutt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a staged forehead strike stopping at 0.85 of reach through Strike.closeStrike; the compiler solves the head strike and feint cutoff.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Merges literal technique headbutt and feint 0.85 overrides onto the authored params and forwards to Strike.closeStrike, without computing the forehead path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStageFight.stageHeadbutt` keeps its promise: Composes a staged forehead strike stopping at 0.85 of reach through Strike.closeStrike; the compiler solves the head strike and feint cutoff. The namespace SDK cases in `packages/motions/src/executable/cases/feature/stageFightFeatures.ts` (stageFightFeatures) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
