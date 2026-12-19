# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.requireStationarySeatAndFeet

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a base that requires a seated entry with a stationary seat and feet, returning the entered part declaration whose support absence or motion the Motion compiler refuses.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls the local entered declaration builder with the literal seated and stationary requirement record; no support or seat state is read or solved here, and the compiler checks the entry.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.requireStationarySeatAndFeet declares: It declares a base that requires a seated entry with a stationary seat and feet, returning the entered part declaration whose support absence or motion the Motion compiler refuses. The public SDK tests packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("requireStationarySeatAndFeet admits fixed seat and feet and refuses a moving seat" and "requireStationarySeatAndFeet refuses a seated entry with no seat support") exercise AutoMovieMotionHumanBase.requireStationarySeatAndFeet through AutoMovieMotionCompiler.human: a fixed seated entry is admitted with its seat contact and deterministic continuous in-range posture, a moving seat prop is refused on the seat axis, a standing entry is refused on the base axis, and the second test expects a seated entry lacking seat support to be refused; the compiler currently accepts that entry.
