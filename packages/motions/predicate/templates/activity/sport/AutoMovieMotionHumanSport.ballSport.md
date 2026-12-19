# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.ballSport

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the chosen team ball skill by delegating to the court pass, court ball, contest, racket stroke or team skill template; the compiler solves the skill.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Switches on the authored kind and forwards the param fields with literal kind and family names to the matching declaration, without computing any ball or body motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.ballSport: Composes the chosen team ball skill by delegating to the court pass, court ball, contest, racket stroke or team skill template; the compiler solves the skill. The concrete case `team-ball-dribble` in `packages/motions/src/executable/cases/ballSportCases.ts` exercises `AutoMovieMotionHumanSport.ballSport` through the public motion composition.
