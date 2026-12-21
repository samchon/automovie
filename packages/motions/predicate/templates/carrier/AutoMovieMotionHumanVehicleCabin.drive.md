# src/templates/carrier/AutoMovieMotionHumanVehicleCabin.ts#AutoMovieMotionHumanVehicleCabin.drive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The left and right pedals move with the seat. The steering hand stays on the rim as the other hand reaches and turns the selector during the mirror check and shift.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanVehicleCabin.drive binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The passing test `"the car cabin keeps the primary grip through the lever stroke and requires its carrier"` in `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleCabin.test.ts` verifies `AutoMovieMotionHumanVehicleCabin.drive` declares a retained `gripOn` on the wheel, a `lookAt` on the mirror ending when the opposite-hand `gripDrive` starts on the selector until `recover`, and runs the declaration through `AutoMovieCompiler.motion.prepare` without staging `car`, verifying a refusal with a non-empty path naming `"car"`. Driving a staged car is exercised in Gallery takes rather than this unit test.
