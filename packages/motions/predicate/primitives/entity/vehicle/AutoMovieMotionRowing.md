# src/primitives/entity/vehicle/AutoMovieMotionRowing.ts#AutoMovieMotionRowing.pull

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The stroke of a rower on a fixed seat is added to a boat's course. Oar angles and the catches come from the vehicle's compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

One field changes its name from `stroke` to `rowing`.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The skiff goes its course on two headings, one catch follows another after the seconds of its own stroke, the oars swing and are back for each catch, and a stroke of no length is refused.

- satisfied: true

# src/primitives/entity/vehicle/AutoMovieMotionRowing.ts#AutoMovieMotionRowing.scull

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A crew with sliding seats shares one stroke on one course. Seats, sweep and dip at each second are produced by the compiler from that stroke.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Its body equals that of `pull`; the sliding seat is one of the author's stroke values.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The shell goes its course on two headings with its slides and oars inside their stops, one catch follows another after the seconds of its own stroke, and a stroke of no length is refused.

- satisfied: true
