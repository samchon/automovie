# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rollerSkate

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Left and right runner pushes precede the coast on the authored glide path.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanVehicleRiding.rollerSkate binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The passing test `"vehicle riding rollerSkate refuses unstaged skate runners"` in `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` runs `AutoMovieMotionHumanVehicleRiding.rollerSkate` through `AutoMovieCompiler.motion.prepare` without staging `skates` and verifies a refusal with a non-empty finding path naming `"skates"`. Staged skating playback is not exercised by this unit test.
