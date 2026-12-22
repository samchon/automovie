# src/primitives/entity/machine/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.clock

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Each tick is one short track of the motor joint. The hands follow through the couplings of the clock's model, which the compiler solves.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The ticks keep the author's angles and seconds and only receive a number for their events.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite plays two ticks and reads 30 and 60 degrees at the motor. That the minute hand moves the hour hand is the model's coupling and is not read there.

# src/primitives/entity/machine/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.pickAndPlace

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Approach, carries and retreat turn into joint tracks that follow each other, and the events `grip` and `release` mark when the load changes hands. The reached poses and the load's path are the compiler's.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Every phase starts where the one before it ends, by looking up the author's end second. No inverse kinematics is attempted, so the author states the joint angles.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A two-body scene is played: the load must be taken at `grip`, let go at `release` and lie somewhere else afterwards. No factory scene uses it.

# src/primitives/entity/machine/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.stroke

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One motor joint goes between two stops under a jerk limit. The seconds this takes come out of the limits in the compiler, and so do the followers through the rig's couplings.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Whether to announce departure and arrival is the single choice in the body.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A stroke to 90 degrees is played, and it has to depart no earlier than asked, arrive later and stand at its stop. A crank or a bridge with followers is not played.
