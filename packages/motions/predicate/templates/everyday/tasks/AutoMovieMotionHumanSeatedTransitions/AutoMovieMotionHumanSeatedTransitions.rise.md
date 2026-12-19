# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.rise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared seated rise from src/internal/seated-transitions/seatedRise.ts#seatedRise for the seated entry, push preference and authored seatOff, standing and total seconds.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanSeatedTransitions.rise delegates to seatedRise, which composes the unweight, push and standing declarations on the entered seat; the Motion compiler computes the rising posture and foot supports.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSeatedTransitions.rise` rises from a seated entry, releasing seat bearing at `seatOff`, reaching standing decisively at `standing`, ending standing with the stand cut opening at standing and refusing a standing entry as a base finding; its test `Preserve authored cues and chair support for seated continuations` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.test.ts` verifies those release and standing cues and end, seat-contact ending at seatOff, the stand-cut opening and the base refusal.
