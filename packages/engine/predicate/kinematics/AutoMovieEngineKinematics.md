# src/kinematics/AutoMovieEngineKinematics.ts#AutoMovieEngineKinematics.prepareArticulatedRig

## @evidence contracts/development/common.md#meaningful-documentation

The declaration describes a named rigid tree, its spherical and one-axis joint inputs, and the malformed data it refuses with `RangeError`. A malformed spherical basis keeps the first axis diagnostic, prefixed by the rig and bone names.

## @evidence contracts/development/implementation.md#principled-implementation

Preparation checks the declared tree, rigid rest transforms and joint domains before exposing a reader. Spherical joints use the shared basis validator and normalization, with the rig's documented `RangeError` at the point that the validator reports its first issue. The same validation checks axis direction, mutual orthogonality and compatible rotation metadata for all basis consumers.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation creates the parent-first slots and joint motions once. Its repeated name lookups and parent scans take quadratic time in the number of bones. A demand marks requested links and their ancestors once. Each read resolves scalar travels in the prepared coupling order, scans the slots in parent-first order to compose only marked links and returns fresh world frames. The reader owns slot storage proportional to the number of bones.
