# src/templates/locomotion/walking/AutoMovieMotionAnimal.ts#AutoMovieMotionAnimal.does

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares the beats of the act with the way of the trunk, the feet that stand, slide or are raised, the resting sites and the joint bends (`AutoMovieMotionAnimal.ts:97-204`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`feet` is a required authored input of `IAct` (`AutoMovieMotionAnimal.ts:62,82`); the builder supplies no quadruped foot default and scales the authored/named row directly by `size`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionAnimal.test.ts:26-80` inspects the declared statements only; no test plays the act through the public SDK, and `mirrored` is not observed. Add SDK tests for the order, the joins, the whole act and each option. The suite was not run in this review.

- satisfied: false

