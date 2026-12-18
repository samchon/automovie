# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.shift

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared one-place seated shift from src/internal/seated-transitions/seatedShift.ts#seatedShift for the seated entry, direction and authored seatOff, seatContact and total seconds.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanSeatedTransitions.shift delegates to seatedShift, which composes the unweight, scoot and reseat declarations over the current stationary seat; the Motion compiler fits the shifted seated motion.
