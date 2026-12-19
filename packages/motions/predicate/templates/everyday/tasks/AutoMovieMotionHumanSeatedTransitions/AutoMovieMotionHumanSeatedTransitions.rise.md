# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.rise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared seated rise from src/internal/seated-transitions/seatedRise.ts#seatedRise for the seated entry, push preference and authored seatOff, standing and total seconds.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanSeatedTransitions.rise delegates to seatedRise, which composes the unweight, push and standing declarations on the entered seat; the Motion compiler computes the rising posture and foot supports.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test


AutoMovieMotionHumanSeatedTransitions.rise declares rising from a stationary seat onto grounded feet with authored seatOff and standing seconds and optional push preference; no valid public SDK feature-promise test currently exercises it, so its promise and shared-law checks remain open.
