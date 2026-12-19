# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.sit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared sitting action from src/internal/everyday/everydaySit.ts#everydaySit for the performer, declared seat, back, legs and hold, ending on the seated base.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.sit delegates to everydaySit, which composes the seat approach, contact and seated support declarations; the Motion compiler fits the posture and seat contact.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanEveryday.sit declares: Returns the prepared sitting action from src/internal/everyday/everydaySit.ts#everydaySit for the performer, declared seat, back, legs and hold, ending on the seated base. The public SDK feature cases in packages/motions/src/executable/cases/feature/armWrestleFeatures.ts ("sit", "armWrestleRole"); packages/motions/src/executable/cases/feature/rideFeatures.ts ("ride-motorcycle-seated", "sit", "rideSeated") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
