# src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.assistedTransferBody

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the performer's shared-transfer role through src/internal/assisted-transitions/prepareAssistedTransferRole.ts#prepareAssistedTransferRole, which declares the role's grip, support and clock for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGroup.assistedTransferBody delegates to prepareAssistedTransferRole and its declareAssistedTransferClock and declareAssistedTransferSupport helpers, which only assemble the role's declarations from parameters and cited seat-transfer timing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGroup.assistedTransferBody declares: Prepares the performer's shared-transfer role through src/internal/assisted-transitions/prepareAssistedTransferRole.ts#prepareAssistedTransferRole, which declares the role's grip, support and clock for the Motion compiler. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
