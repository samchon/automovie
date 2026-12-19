# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.sitCarried

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared high or astride seat mount from src/internal/everyday/everydaySit.ts#everydaySit for the performer, seat, optional carrier and seated hold, carrying the seat bearing over the named carrier.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanSeatedTransitions.sitCarried delegates to everydaySit with the carrier-bearing seat declaration; the Motion compiler resolves the mount and moving support.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSeatedTransitions.sitCarried` mounts a fixed, high or carrier-owned seat to a seated end, keeps seat bearing on the ground or following the carrier prop from `seatContact` through the end, plants both feet on a fixed seat and refuses a distant seat; its test `mounts a raised carrier seat and refuses a distant seat` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.test.ts` verifies the fixed-seat and raised-carrier outcomes, seatContact before seated, carrier-prop bearing from seatContact to the end, both fixed-seat plants and the distant-seat reach refusal on contacts[2].target.
