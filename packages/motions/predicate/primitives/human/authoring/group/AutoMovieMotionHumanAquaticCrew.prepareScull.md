# src/primitives/human/authoring/group/AutoMovieMotionHumanAquaticCrew.ts#AutoMovieMotionHumanAquaticCrew.prepareScull

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the bow and stroke rowers' declarations on the oared hull, each a ride base with feet, trunk lean keys and two gripOn contacts authored for the Motion compiler to resolve.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls aquaticCrewRower twice, which only builds ride, trunkLean and gripOn records from the hull sites, authored instants and the cited SCULL_CATCH_LEAN and SCULL_FINISH_LEAN data; no rowing geometry or contact position is calculated here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test 'seats each rower on their own sliding seat, braces both feet, holds both handles and leans forward to the catch and back to the extraction, for any body on either station' in packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanAquaticCrew.test.ts plans the stock double scull with AutoMovieMotionRowing.scull at 3 m/s over 30 m. An m-average and an f-small rower play the declarations on it from its catch2 through extract2 to catch3, on their stations and then on swapped ones. Each rower must keep seat, foot and hand-grip contacts with the shell over that stroke. The seat socket and both grip sockets must meet the station's seat and handle sites at each instant. The spine must open from the catch to the extraction and close again by the next catch. All of this is played twice under the bounds every motion keeps. It fails at HEAD before anything plays: the compiler has no service for the vehicle movement (#5409). Unmeasured until it does: every promise above, and the hull's extract2 instant, which no rowed plan publishes (#5431).
