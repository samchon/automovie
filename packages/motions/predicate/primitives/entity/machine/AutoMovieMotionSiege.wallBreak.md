# src/primitives/entity/machine/AutoMovieMotionSiege.ts#AutoMovieMotionSiege.wallBreak

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring the wall breaking at the projectile's landing and dropping or separating its pieces; the compiler handles fracture motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Selects fractureFall or fractureSeparate based on supplied velocities and assembles the source, landing cue and projectile reference literals only.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionSiege.wallBreak` keeps its promise: Returns a rigid movement declaring the wall breaking at the projectile's landing and dropping or separating its pieces; the compiler handles fracture motion. No dedicated valid SDK test in the checkout yet exercises this siege act through the public performance; its trebuchet and wall-break promises remain reported blockers.
