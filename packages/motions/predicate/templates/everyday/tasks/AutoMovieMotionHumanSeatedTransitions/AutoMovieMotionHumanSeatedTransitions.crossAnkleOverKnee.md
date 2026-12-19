# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.crossAnkleOverKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared seated ankle cross and return from src/internal/seated-transitions/seatedAnkleCross.ts#seatedAnkleCross for the seated entry, raised side and authored hold seconds, composing the foot lift, knee contact and return declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanSeatedTransitions.crossAnkleOverKnee calls seatedAnkleCross, which declares the ankle-over-knee support and contact events from parameters; the Motion compiler fits the leg path and seat supports.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `Preserve authored cues and chair support for seated continuations` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.test.ts` drives `AutoMovieMotionHumanSeatedTransitions.crossAnkleOverKnee` from a seated entry, verifying ankleContact/ankleRelease/footDown order and timing, the right ankle lifting toward the left knee and returning to its entry plant, seat and left-foot supports held throughout, the sit acceptance and rise cut at footDown, and a negative hold refused on phases[1].length.
