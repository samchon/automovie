# src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.borne

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the carried performer through src/internal/assisted-transitions/humanCarriedBorne.ts#humanCarriedBorne, declaring the carried role on the shared bearer clock for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGroup.borne calls humanCarriedBorne, which uses declareHumanCarriedClock and declareHumanCarriedWeight to pass authored carry data and role declarations; the Motion compiler solves the coupled motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGroup.borne prepares the carried role on the bearer's shared clock. The public SDK test 'prepares the carried role on the shared bearer clock' in packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.test.ts compiles the carried role and currently receives the compiler finding 'the compiler has no service for bearPerson yet' at groups[0][0].
