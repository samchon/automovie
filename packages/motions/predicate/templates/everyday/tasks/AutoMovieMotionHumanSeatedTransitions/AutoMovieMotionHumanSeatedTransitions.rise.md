# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.rise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared seated rise from src/internal/seated-transitions/seatedRise.ts#seatedRise for the seated entry, push preference and authored seatOff, standing and total seconds.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanSeatedTransitions.rise delegates to seatedRise, which composes the unweight, push and standing declarations on the entered seat; the Motion compiler computes the rising posture and foot supports.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `Preserve authored cues and chair support for seated continuations` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.test.ts` drives `AutoMovieMotionHumanSeatedTransitions.rise` with authored seatOff, standing and seconds, verifying the seat bearing releases at seatOff, standing is reached decisively at its cue, the action ends standing with the stand cut opening at standing, and a standing entry is refused as a base finding.
