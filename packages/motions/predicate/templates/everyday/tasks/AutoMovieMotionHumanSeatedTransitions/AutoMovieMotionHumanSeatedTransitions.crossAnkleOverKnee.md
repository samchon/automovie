# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.crossAnkleOverKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared seated ankle cross and return from src/internal/seated-transitions/seatedAnkleCross.ts#seatedAnkleCross for the seated entry, raised side and authored hold seconds, composing the foot lift, knee contact and return declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanSeatedTransitions.crossAnkleOverKnee calls seatedAnkleCross, which declares the ankle-over-knee support and contact events from parameters; the Motion compiler fits the leg path and seat supports.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test


AutoMovieMotionHumanSeatedTransitions.crossAnkleOverKnee declares resting one ankle across the opposite knee and returning it to the floor while the seat and opposite foot keep their supports; no valid public SDK feature-promise test currently exercises it, so its promise and shared-law checks remain open.
