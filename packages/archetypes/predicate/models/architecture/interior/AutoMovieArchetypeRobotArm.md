# src/models/architecture/interior/AutoMovieArchetypeRobotArm.ts#AutoMovieArchetypeRobotArm.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Seven joints and the solids each carries are declared, from the waist to a pair of fingers of which one follows the other. No reach, path or grip force is stated.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Every axis stands at a sum of the author's own lengths, the forearm's thickness is an authored share of the upper arm's, and each finger stops when it has crossed half the jaw. Joint limits are authored whole degrees.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The robot-arm cases find the grip ahead of the waist by the forearm and below the elbow by hand and finger, close the fingers upon each other and raise the hand by the elbow, and refuse an arm that starts inside the floor.

- satisfied: false
