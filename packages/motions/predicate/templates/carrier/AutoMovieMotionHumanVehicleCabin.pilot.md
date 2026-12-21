# src/templates/carrier/AutoMovieMotionHumanVehicleCabin.ts#AutoMovieMotionHumanVehicleCabin.pilot

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The primary hand stays on the yoke throughout instrument scan, throttle motion and recovery. The opposite hand drives the throttle joint on the seated clock.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanVehicleCabin.pilot binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The passing test `"the aircraft cabin keeps the primary grip through the lever stroke and requires its carrier"` in `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleCabin.test.ts` verifies `AutoMovieMotionHumanVehicleCabin.pilot` declares a retained `gripOn` on the yoke, a `lookAt` on the instrument ending when the opposite-hand `gripDrive` starts on the throttle until `recover`, and runs the declaration through `AutoMovieCompiler.motion.prepare` without staging `aircraft`, verifying a refusal with a non-empty path naming `"aircraft"`. Piloting a staged aircraft is not exercised by this unit test.
