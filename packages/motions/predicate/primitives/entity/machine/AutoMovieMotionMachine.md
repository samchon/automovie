# src/primitives/entity/machine/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.clock

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Each tick is one short track of the motor joint. The hands follow through the couplings of the clock's model, which the compiler solves.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The ticks keep the author's angles and seconds and only receive a number for their events.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two clocks stand at the angle of each tick once it is over and name the ticks in order, and a tick past the joint's stop is refused. That a minute hand moves the hour hand is the model's coupling.

- satisfied: true

# src/primitives/entity/machine/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.pickAndPlace

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Approach, carries and retreat turn into joint tracks that follow each other, and the events `grip` and `release` mark when the load changes hands. The reached poses and the load's path are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Every phase starts where the one before it ends, by looking up the author's end second. No inverse kinematics is attempted, so the author states the joint angles.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two loads wait until `grip`, are lifted, carried and set down by their own ways, lie there after `release`, and a holder the machine does not have is refused.

- satisfied: true

# src/primitives/entity/machine/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.stroke

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One motor joint goes between two stops under a jerk limit. The seconds this takes come out of the limits in the compiler, and so do the followers through the rig's couplings.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Whether to announce departure and arrival is the single choice in the body.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Strokes of different rate depart no earlier than asked, never turn faster than their rate, arrive later the slower they are and stand at their stop, and a negative rate is refused.

- satisfied: true
