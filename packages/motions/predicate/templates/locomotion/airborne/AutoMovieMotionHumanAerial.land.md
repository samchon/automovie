# src/templates/locomotion/airborne/AutoMovieMotionHumanAerial.ts#AutoMovieMotionHumanAerial.land

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs landing recovery through aerialLand, which declares an AutoMovieMotionHumanFlight.land from start to end with authored feet, surface and depth and returns the prepared landing over the recover parameter.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

aerialLand only wraps the authored landing fields into the Flight.land primitive and binds it to its module-constant AutoMovieMotionCompiler.human composition, whose absorb phase lasts the recover parameter; the compiler computes the touchdown absorption and rise.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanAerial.land declares: Runs landing recovery through aerialLand, which declares an AutoMovieMotionHumanFlight.land from start to end with authored feet, surface and depth and returns the prepared landing over the recover parameter. The public SDK feature cases in packages/motions/src/executable/cases/feature/aerialFeatures.ts ("land", "aerial-jump-up", "jump"); packages/motions/src/executable/cases/feature/gymnasticsFeatures.ts ("gymnastics-handstand", "gymnastics", "salto") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
