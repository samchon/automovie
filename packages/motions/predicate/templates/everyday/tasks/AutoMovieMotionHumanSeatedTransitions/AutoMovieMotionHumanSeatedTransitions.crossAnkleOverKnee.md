# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.crossAnkleOverKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared seated ankle cross and return from src/internal/seated-transitions/seatedAnkleCross.ts#seatedAnkleCross for the seated entry, raised side and authored hold seconds, composing the foot lift, knee contact and return declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanSeatedTransitions.crossAnkleOverKnee calls seatedAnkleCross, which declares the ankle-over-knee support and contact events from parameters; the Motion compiler fits the leg path and seat supports.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSeatedTransitions.crossAnkleOverKnee` lifts one seated ankle across the opposite knee for the authored hold, returns it to the floor, keeps seat and opposite-foot supports, opens rise and repeat cuts at `footDown`, and refuses a negative hold; its test `Preserve authored cues and chair support for seated continuations` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.test.ts` verifies ankleContact/ankleRelease/footDown timing, the ankle lift and return, held seat and left-foot supports, sit acceptance and the rise cut, and the phases[1].length refusal.
