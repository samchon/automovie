# src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.assistedTransfer

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the mutual role declaration from src/internal/assisted-transitions/assistedTransferMutual.ts#assistedTransferMutual naming helper and helped roles and their assistedTransferBody act.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGroup.assistedTransfer calls assistedTransferMutual, which constructs the mutual role data and act mapping only; it computes no transfer motion and the compiler prepares each role.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGroup.assistedTransfer declares the mutual helper and helped roles and their partner assignment on one shared action. The public SDK test 'assigns the helper and helped roles to each other's partner on one shared action' in packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.test.ts verifies roles, shared action name, role parameters, partner mapping and fresh instances per call.
