# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.jumpShot

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a two-foot jump shot with gather, takeoff, release, follow, touchdown and stood phases, lifted held ball and release toward target; the compiler solves the jump, arm and ball flight.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playCourtShot and declareCourtShot, which write literal default apex, depth, push, air shares, ground shares and jump-shot key table entries from authored options and the aerial course helper, without computing the jump.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCourt.jumpShot promises a two-foot jump that releases the held ball toward the target while airborne and lets it go by the follow-through. The feature case `court-jump-shot` in `packages/motions/src/executable/cases/feature/courtFeatures.ts` shoots a ball held in the right hand at a rim 3.05 m high and 4 m ahead, and requires `gather`, `takeoff`, `release` and `follow` in that order, both feet off the floor at `release`, and the right hand no longer gripping the ball at `follow`.
