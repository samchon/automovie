# src/templates/locomotion/walking/AutoMovieMotionAnimal.ts#AutoMovieMotionAnimal.does

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares the beats of the act with the way of the trunk, the feet that stand, slide or are raised, the resting sites and the joint bends (`AutoMovieMotionAnimal.ts:97-204`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`feet` is a required authored input of `IAct` (`AutoMovieMotionAnimal.ts:62,82`); the builder supplies no quadruped foot default and scales the authored/named row directly by `size`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionAnimal.test.ts` checks structural declarations and plays `does` (`spin`) through the SDK on a horse with `mirrored: false` and `mirrored: true`, asserting beat order, opposite yaw mirroring, and trunk join continuity. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

