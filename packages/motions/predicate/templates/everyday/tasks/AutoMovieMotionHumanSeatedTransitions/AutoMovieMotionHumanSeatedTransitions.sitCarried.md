# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.sitCarried

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared high or astride seat mount from src/internal/everyday/everydaySit.ts#everydaySit for the performer, seat, optional carrier and seated hold, carrying the seat bearing over the named carrier.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanSeatedTransitions.sitCarried delegates to everydaySit with the carrier-bearing seat declaration; the Motion compiler resolves the mount and moving support.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSeatedTransitions.sitCarried declares: Returns the prepared high or astride seat mount from src/internal/everyday/everydaySit.ts#everydaySit for the performer, seat, optional carrier and seated hold, carrying the seat bearing over the named carrier. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
