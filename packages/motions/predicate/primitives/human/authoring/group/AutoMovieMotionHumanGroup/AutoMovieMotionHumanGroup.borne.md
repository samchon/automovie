# src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.borne

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the carried performer through src/internal/assisted-transitions/humanCarriedBorne.ts#humanCarriedBorne, declaring the carried role on the shared bearer clock for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGroup.borne calls humanCarriedBorne, which uses declareHumanCarriedClock and declareHumanCarriedWeight to pass authored carry data and role declarations; the Motion compiler solves the coupled motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGroup.borne declares: Prepares the carried performer through src/internal/assisted-transitions/humanCarriedBorne.ts#humanCarriedBorne, declaring the carried role on the shared bearer clock for the Motion compiler. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
