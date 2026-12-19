# src/primitives/human/authoring/group/AutoMovieMotionHumanAquaticCrew.ts#AutoMovieMotionHumanAquaticCrew.prepareScull

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the bow and stroke rowers' declarations on the oared hull, each a ride base with feet, trunk lean keys and two gripOn contacts authored for the Motion compiler to resolve.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls aquaticCrewRower twice, which only builds ride, trunkLean and gripOn records from the hull sites, authored instants and the cited SCULL_CATCH_LEAN and SCULL_FINISH_LEAN data; no rowing geometry or contact position is calculated here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanAquaticCrew.prepareScull prepares the bow and stroke roles with their seats, stretchers, handles and hull sites on the shared catch and release instants. The public SDK tests 'keeps both rowers on their own seats, stretchers and handles through the drive' and 'follows the authored hull names, interval instants and repeated calls' in packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanAquaticCrew.test.ts verify both rowers, their distinct performers and sites, rower trunk phases, output names and deterministic repeats.
