# src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.monkeyTraverse

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Crosses a fixed rope with hands and hooked feet through apparatusMonkeyTraverse, pairing AutoMovieMotionHumanBase.prepareRopeTraverse for the monkey style with its clock and traversing phase to return the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

apparatusMonkeyTraverse only selects the literal traverse kind and monkey style for prepareRopeTraverse, which builds the climb and clock declarations, and then compiles through prepareBuiltinMotion; the compiler computes the hang, grips and foot hooks.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanApparatus.monkeyTraverse declares: Crosses a fixed rope with hands and hooked feet through apparatusMonkeyTraverse, pairing AutoMovieMotionHumanBase.prepareRopeTraverse for the monkey style with its clock and traversing phase to return the prepared result. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
