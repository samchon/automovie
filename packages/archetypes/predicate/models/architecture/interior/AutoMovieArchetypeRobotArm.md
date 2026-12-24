# src/models/architecture/interior/AutoMovieArchetypeRobotArm.ts#AutoMovieArchetypeRobotArm.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Seven joints and the solids each carries are declared, from the waist to a pair of fingers that run along a beam, one following the other. The author states how far each axis turns. No reach, path or grip force is stated.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Every axis stands at a sum of the author's own lengths. The lesser sizes, such as the forearm's thickness, are authored shares of the greater ones that an author replaces by a size of their own. Relations keep the column on its plate, the shoulder clear of it and both fingers on the beam. The hand's three runs fit its length by one sum.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The robot-arm cases find the grip ahead of the waist by the forearm and below the elbow by hand and finger, close the fingers upon each other and raise the hand by the elbow. A heavier arm of an author's own sizes keeps its fingers on the beam while the waist and shoulder turn, and an arm in the floor, a column over its plate, a hand without a palm and an axis past its range are refused. The own arm and the new refusals have not run. Repair: run `src/executable/cases/robotArmCases.ts` in CI.

- satisfied: false
