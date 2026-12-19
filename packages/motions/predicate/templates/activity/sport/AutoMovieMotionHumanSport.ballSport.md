# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.ballSport

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the chosen team ball skill by delegating to the court pass, court ball, contest, racket stroke or team skill template; the compiler solves the skill.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Switches on the authored kind and forwards the param fields with literal kind and family names to the matching declaration, without computing any ball or body motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.ballSport: Composes the chosen team ball skill by delegating to the court pass, court ball, contest, racket stroke or team skill template; the compiler solves the skill. It promises the chosen team skill as a stroke that ends standing. The feature cases `sport-ball-dig`, `sport-ball-set` and `sport-ball-throwIn` in `packages/motions/src/executable/cases/feature/sportFeatures.ts` play each skill without a ball and require `ready`, `strokeStart`, `stroke`, `strokeEnd` and `relax` in that order and a standing end.
