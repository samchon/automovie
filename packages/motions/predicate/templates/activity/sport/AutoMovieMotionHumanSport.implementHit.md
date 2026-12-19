# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.implementHit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the address, ready and impact phases of a two-handed implement stroke with trunk lean, optional trunk turn, lead arm strike, support grip and ball impact; the compiler solves the stroke, grip and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playImplementHit, which writes literal phase durations, trunk turns and lean from authored fields plus support site and freedom references, without computing the swing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.implementHit: Composes the address, ready and impact phases of a two-handed implement stroke with trunk lean, optional trunk turn, lead arm strike, support grip and ball impact; the compiler solves the stroke, grip and contact. It promises a held implement that strikes the ball at `impact` and sends it off. The feature cases `sport-golf-drive` and `sport-golf-putt` in `packages/motions/src/executable/cases/feature/golfFeatures.ts` take a driver or a putter up by its primary grip, address the ball and strike it from a tee or along the floor, and require the ball within the site tolerance of its place from the film start to `impact` and moving along the floor by more than the site tolerance from `impact` to the film end.
