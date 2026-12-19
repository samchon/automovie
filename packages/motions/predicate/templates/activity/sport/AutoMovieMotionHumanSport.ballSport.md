# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.ballSport

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the chosen team ball skill by delegating to the court pass, court ball, contest, racket stroke or team skill template; the compiler solves the skill.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Switches on the authored kind and forwards the param fields with literal kind and family names to the matching declaration, without computing any ball or body motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSport.ballSport` keeps its promise: Composes the chosen team ball skill by delegating to the court pass, court ball, contest, racket stroke or team skill template; the compiler solves the skill. The SDK test coverage in `packages/motions/src/executable/cases/feature/sportFeatures.ts` (sport-ball-*) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
