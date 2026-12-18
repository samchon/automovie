# src/primitives/entity/machine/AutoMovieMotionSiege.ts#AutoMovieMotionSiege.wallBreak

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring the wall breaking at the projectile's landing and dropping or separating its pieces; the compiler handles fracture motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Selects fractureFall or fractureSeparate based on supplied velocities and assembles the source, landing cue and projectile reference literals only.
