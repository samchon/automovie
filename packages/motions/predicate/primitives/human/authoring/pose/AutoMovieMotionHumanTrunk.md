# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.bow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The trunk pitches forward about the hip joints alone. Legs and spine are held by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Backwards is written as a negative shift.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies pitch chest and hips by the stated angle, plain and with the hips sent back by the stated metres, over soles that stay, and stand up again. A bow through the own legs is refused.

- satisfied: true

# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.crouch

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The knees' bend and the trunk's inclination are stated. The height of the hips follows from the legs. `back`, `legs` and `prepares` wait at the `@todo` there for hips led to a stated place and for a lead before the act.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

A depth in degrees is kept apart from one in metres.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies bend their knees by two stated angles, or lower their hips by the stated metres, under a trunk inclined as asked, and rise again. A crouch below the floor is refused. The case that sends the hips back stays red until the engine leads them. One planted leg and the lead have no case.

- satisfied: false

# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.head

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A point of the head is brought to a goal. Neck and trunk help as far as they are allowed. The `@todo` there waits for a point of the head that spine and neck lead to a goal. Until then the compiler refuses it.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The point is one of the body's sites and its place is not calculated.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies have to bring the mouth to a place and hold it there over soles that stay. It stays red until the engine solves the head.

- satisfied: false

# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.lean

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A direction with an angle, or goals that must come within reach, describe a lean. The least lean for the goals is found by the compiler. A lean aside by an angle, one about the ankles, one found for a hand and the lead of `prepares` wait at the `@todo` there.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The two ways of asking are not converted.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies lean ahead and back by the stated angles, with the pelvis from the hips and without it from the spine, and bring the mouth to two places ahead of them. A lean past the hips is refused. The cases aside, about the ankles and for a hand stay red until the engine solves them.

- satisfied: false

# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.turn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A yaw or a target turns the trunk, and the head may keep its direction.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The yaw to a target is not computed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies turn the chest left and right by the stated yaw, toward a place, and with the hips. The head keeps its direction when it is righted and goes along when it is not. A turn past the spine is refused.

- satisfied: true
