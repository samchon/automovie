# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.rimHand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declares a live hand goal targeting the front rim arc at the given radius and side share for one or two hands; the compiler places the palm on the moving rim.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds the literal ring target with the authored radius and one of the fixed shares 0.25, 0.375 or 0.125 from the hand count and side, without reading hoop geometry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCourt.rimHand: Declares a live hand goal targeting the front rim arc at the given radius and side share for one or two hands; the compiler places the palm on the moving rim. The public SDK test `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSportTemplates.test.ts` ("court rimHand builds a ring goal on the hoop rim opening") exercises `AutoMovieMotionHumanCourt.rimHand` directly and asserts that court rimHand builds a ring goal on the hoop rim opening.
