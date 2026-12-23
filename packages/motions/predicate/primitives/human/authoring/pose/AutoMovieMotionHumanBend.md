# src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.arm

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The elbow is told where to point by shares of the upper arm from the shoulder, at hip or shoulder height. The frame is laid out on each body.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Outward changes its sign with the side. No elbow position is computed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The frames for both sides are compared in the pose suite. The crossed arms, the rackets and the throws are played with it.

- satisfied: true

# src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.crossed

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Each palm is given a place on the skin of the other upper arm, and one forearm rests on the other. The two goals and the rest wait: each arm's goal lies on the arm that the other goal moves, and the engine neither closes that loop nor plays a forearm that rests on another. The function carries the tag.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Which arm lies over the other, where each palm lies and where each elbow points are the author's. The function only names the opposite arm.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies fold their arms with either forearm on top. Each palm must lie on the skin of the other upper arm, and the upper forearm ahead of the lower. The cases fail until the loop is closed.

- satisfied: true

# src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.forearmLevel

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The forearm is to stay level, and the elbow goes where that puts it.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It is one word.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The word is compared in the shared test, and the bow stroke of the instrument suite is played with it.

- satisfied: true

# src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.level

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The upper arm is to stay level while the hand keeps its goal.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The policy has no angle.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Its spelling is all the unit test can see. No salute is played with it here. The outcome, an upper arm at one height, is unread.

- satisfied: false

# src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.solve

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The elbow is left to the strain of the arm, which the compiler makes smallest.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It gives up a choice and adds none.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The declared policy is compared. What the strain prefers is tested in the package that computes it. No case of this package plays a reach with it.

- satisfied: false

# src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.toward

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The joint bends toward a frame that may move.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The target is wrapped and not read.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

In a played test the elbow points to the authored pole while the palm stays on its goal.

- satisfied: true
