# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.implementHit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the address, ready and impact phases of a two-handed implement stroke with trunk lean, optional trunk turn, lead arm strike, support grip and ball impact; the compiler solves the stroke, grip and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playImplementHit, which writes literal phase durations, trunk turns and lean from authored fields plus support site and freedom references, without computing the swing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.implementHit: Composes the address, ready and impact phases of a two-handed implement stroke with trunk lean, optional trunk turn, lead arm strike, support grip and ball impact; the compiler solves the stroke, grip and contact. The concrete case `sport-golf-drive` in `packages/motions/src/executable/cases/feature/golfFeatures.ts` exercises `AutoMovieMotionHumanSport.implementHit` through the public motion composition.
