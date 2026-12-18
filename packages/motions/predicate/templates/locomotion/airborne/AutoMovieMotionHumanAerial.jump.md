# src/templates/locomotion/airborne/AutoMovieMotionHumanAerial.ts#AutoMovieMotionHumanAerial.jump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs a two-foot vertical or spot jump through aerialJump, combining AutoMovieMotionHumanFlight.takeoff and an arc built from aerialCourse on push and flight phases and returning the prepared jump.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

aerialJump calls aerialCourse, which only packages the authored apex and optional spot into a course record, passes authored push, depth and arms to Flight.takeoff and compiles through prepareBuiltinMotion; the compiler plans the launch, flight and touchdown timing.
