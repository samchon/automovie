# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.baseball

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the chosen baseball fielding crouch, ground-ball reception or batting stance by delegating to the position or implement-address template; the compiler solves the stance, glove or bat pose.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Switches on the authored position kind, adds the literal family baseball and optional implement bat field, and forwards to playImplementAddress or playBaseballPosition without computing pose.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSport.baseball` keeps its promise: Composes the chosen baseball fielding crouch, ground-ball reception or batting stance by delegating to the position or implement-address template; the compiler solves the stance, glove or bat pose. The SDK test coverage in `packages/motions/src/executable/cases/feature/sportFeatures.ts` (sport-baseball-*) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
