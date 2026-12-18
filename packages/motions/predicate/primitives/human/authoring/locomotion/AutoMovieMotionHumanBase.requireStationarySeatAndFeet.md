# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.requireStationarySeatAndFeet

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a base that requires a seated entry with a stationary seat and feet, returning the entered part declaration whose support absence or motion the Motion compiler refuses.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls the local entered declaration builder with the literal seated and stationary requirement record; no support or seat state is read or solved here, and the compiler checks the entry.
