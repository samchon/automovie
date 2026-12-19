# src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.assistedTransferBody

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the performer's shared-transfer role through src/internal/assisted-transitions/prepareAssistedTransferRole.ts#prepareAssistedTransferRole, which declares the role's grip, support and clock for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGroup.assistedTransferBody delegates to prepareAssistedTransferRole and its declareAssistedTransferClock and declareAssistedTransferSupport helpers, which only assemble the role's declarations from parameters and cited seat-transfer timing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGroup.assistedTransferBody prepares the helper or helped body on the shared transfer clock. The public SDK test 'prepares the assisted transfer helper on the shared transfer clock' in packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.test.ts verifies the 1.4 s end, clasped event, contacts and repeatable result through the public SDK.
