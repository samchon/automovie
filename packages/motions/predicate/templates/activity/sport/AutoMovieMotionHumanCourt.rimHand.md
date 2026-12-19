# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.rimHand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declares a live hand goal targeting the front rim arc at the given radius and side share for one or two hands; the compiler places the palm on the moving rim.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds the literal ring target with the authored radius and one of the fixed shares 0.25, 0.375 or 0.125 from the hand count and side, without reading hoop geometry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCourt.rimHand: Declares a live hand goal targeting the front rim arc at the given radius and side share for one or two hands; the compiler places the palm on the moving rim. It promises a live hand goal on the hoop's `rimOpening` ring at the given radius: a lone palm at the front edge and paired palms 45 degrees either side of it. The public SDK test `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSportTemplates.test.ts` ("court rimHand places the hand on the hoop's rim opening, paired palms 45 degrees apart") requires the lone and the paired goals to place the named hand on the ring of the named hoop's `rimOpening` site at the given radius with live tracking, and the paired left and right palms to sit an eighth of the ring, 45 degrees, either side of the lone palm's place, the left on the greater share; it does not place a palm on a played hoop, so the front-edge position is not verified.
