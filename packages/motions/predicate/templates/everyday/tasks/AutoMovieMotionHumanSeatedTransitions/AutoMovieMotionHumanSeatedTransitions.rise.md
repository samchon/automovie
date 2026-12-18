# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.rise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared seated rise from src/internal/seated-transitions/seatedRise.ts#seatedRise for the seated entry, push preference and authored seatOff, standing and total seconds.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanSeatedTransitions.rise delegates to seatedRise, which composes the unweight, push and standing declarations on the entered seat; the Motion compiler computes the rising posture and foot supports.
