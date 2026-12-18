# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.crossAnkleOverKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared seated ankle cross and return from src/internal/seated-transitions/seatedAnkleCross.ts#seatedAnkleCross for the seated entry, raised side and authored hold seconds, composing the foot lift, knee contact and return declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanSeatedTransitions.crossAnkleOverKnee calls seatedAnkleCross, which declares the ankle-over-knee support and contact events from parameters; the Motion compiler fits the leg path and seat supports.
