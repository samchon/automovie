# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.sitCarried

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared high or astride seat mount from src/internal/everyday/everydaySit.ts#everydaySit for the performer, seat, optional carrier and seated hold, carrying the seat bearing over the named carrier.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanSeatedTransitions.sitCarried delegates to everydaySit with the carrier-bearing seat declaration; the Motion compiler resolves the mount and moving support.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `mounts a raised carrier seat and refuses a distant seat` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.test.ts` drives `AutoMovieMotionHumanSeatedTransitions.sitCarried` on an ordinary fixed seat and a raised seat owned by a moving carrier, checking ends seated, decisive seatContact before seated and the action end, seat bearing on the ground for the fixed seat or on the carrier prop from seatContact through the end, both fixed-seat foot plants, and refusal of a distant seat as a reach finding on contacts[2].target.
