# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.parkourVault

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the parkour step-vault phases with the crossing primitive's palm and foot supports through to the far-side landing and stand; the compiler solves the supporting contacts and vault path.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Takes the clock and operation returned by AutoMovieMotionHumanCrossing.prepareVault and passes them to performLayered with the end renamed vaultStood, adding no vault computation.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSport.parkourVault` keeps its promise: Composes the parkour step-vault phases with the crossing primitive's palm and foot supports through to the far-side landing and stand; the compiler solves the supporting contacts and vault path. The SDK test coverage in `packages/motions/src/executable/cases/feature/sportFeatures.ts` (sport-step-vault) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
