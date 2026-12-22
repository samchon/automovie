# src/primitives/entity/vehicle/AutoMovieMotionRowing.ts#AutoMovieMotionRowing.pull

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The stroke of a rower on a fixed seat is added to a boat's course. Oar angles and the catches come from the vehicle's compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

One field changes its name from `stroke` to `rowing`.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The boat goes ten metres in a test which also expects a catch event for each stroke. The rower is not on board in it.

# src/primitives/entity/vehicle/AutoMovieMotionRowing.ts#AutoMovieMotionRowing.scull

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A crew with sliding seats shares one stroke on one course. Seats, sweep and dip at each second are produced by the compiler from that stroke.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Its body equals that of `pull`; the sliding seat is one of the author's stroke values.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite plays a shell and reads every seat within its slide, every oar within its sweep and dip, and all of them at phase zero on a catch.
