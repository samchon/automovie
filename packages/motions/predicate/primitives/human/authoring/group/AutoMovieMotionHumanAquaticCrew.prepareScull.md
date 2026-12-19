# src/primitives/human/authoring/group/AutoMovieMotionHumanAquaticCrew.ts#AutoMovieMotionHumanAquaticCrew.prepareScull

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the bow and stroke rowers' declarations on the oared hull, each a ride base with feet, trunk lean keys and two gripOn contacts authored for the Motion compiler to resolve.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls aquaticCrewRower twice, which only builds ride, trunkLean and gripOn records from the hull sites, authored instants and the cited SCULL_CATCH_LEAN and SCULL_FINISH_LEAN data; no rowing geometry or contact position is calculated here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanAquaticCrew.prepareScull declares: It returns the bow and stroke rowers' declarations on the oared hull, each a ride base with feet, trunk lean keys and two gripOn contacts authored for the Motion compiler to resolve. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
