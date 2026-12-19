# src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.bearing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the bearer role through src/internal/assisted-transitions/humanCarriedBearing.ts#humanCarriedBearing, declaring which performer bears whom and the shared carry clock for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGroup.bearing delegates to humanCarriedBearing with declareHumanCarriedClock and declareHumanCarriedWeight helpers that select roles from authored parameters and emit declarations only.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGroup.bearing prepares the bearing role on the bearer's shared clock. The public SDK test 'prepares the bearing role on the shared bearer clock' in packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.test.ts compiles the bearing role and currently receives the compiler finding 'the compiler has no service for bearPerson yet' at groups[0][0].
