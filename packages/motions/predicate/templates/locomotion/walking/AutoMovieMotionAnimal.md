# src/templates/locomotion/walking/AutoMovieMotionAnimal.ts#AutoMovieMotionAnimal.does

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares the beats of the act with the way of the trunk, the feet that stand, slide or are raised, the resting sites, the joint bends and the joints that swing as one wave over the act.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`feet` is a required authored input of `IAct`; the builder supplies no quadruped foot default and scales the authored/named row directly by `size`. The other side of an act is a `symmetry` of the rig that the group names and the engine reads.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionAnimal.test.ts` reads the declarations of `lie`, `sit`, `leap`, `rear` and `spin`, the spin with a small first and last turn, and that of joints that swing. It plays an act and its image through a symmetry of the body, an act of two feet that are planted on a moving platform until it is called off, and one whose support is absent. `AutoMovieMotionAnimal.manner.test.ts` plays `does` under a manner with two seeds, two skill table values, outside-id preservation, and planted-foot checks. Its two played spins remain open on kinematics.

- satisfied: false

