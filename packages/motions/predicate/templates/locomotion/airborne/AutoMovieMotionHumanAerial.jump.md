# src/templates/locomotion/airborne/AutoMovieMotionHumanAerial.ts#AutoMovieMotionHumanAerial.jump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs a two-foot vertical or spot jump through aerialJump, combining AutoMovieMotionHumanFlight.takeoff and an arc built from aerialCourse on push and flight phases and returning the prepared jump.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

aerialJump calls aerialCourse, which only packages the authored apex and optional spot into a course record, passes authored push, depth and arms to Flight.takeoff and binds them to its module-constant AutoMovieMotionCompiler.human composition; the compiler plans the launch, flight and touchdown timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanAerial.jump declares: Runs a two-foot vertical or spot jump through aerialJump, combining AutoMovieMotionHumanFlight.takeoff and an arc built from aerialCourse on push and flight phases and returning the prepared jump. The public SDK feature cases in packages/motions/src/executable/cases/feature/aerialFeatures.ts ("land", "aerial-jump-up", "jump") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
