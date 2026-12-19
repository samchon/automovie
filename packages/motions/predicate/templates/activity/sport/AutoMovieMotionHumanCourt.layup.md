# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.layup

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the one-foot or two-foot layup shot with gather, takeoff, release and landing, plus a one-footed alternative branch when footing is entered; the compiler solves the chosen jump and finish.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal running or two-foot defaults for push, depth, recover and air shares, the aerial or entered course and the cited layup keys, then passes the alternative rule to performLayered without solving the layup.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCourt.layup promises a layup that leaves the floor, releases the held ball at the rim while airborne and lets it go by the follow-through. The feature case `court-layup` in `packages/motions/src/executable/cases/feature/courtFeatures.ts` lays a ball held in the right hand up from standing at a rim 3.05 m high and 4 m ahead, and requires `gather`, `takeoff`, `release` and `follow` in that order, both feet off the floor at `release`, and the right hand no longer gripping the ball at `follow`.
