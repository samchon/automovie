# src/motion/AutoMovieEngineMotionSampling.ts#AutoMovieEngineMotionSampling.prepareInertialTransform

## @evidence contracts/development/common.md#meaningful-documentation

The declaration identifies both one-sided sample pairs, the common positive time step, the decay duration, the follow-through choice, and the target scale copied to the result.

## @evidence contracts/development/implementation.md#principled-implementation

The translation offset is the position difference at the cut. The difference of the preceding and following displacement divided by their common step supplies its estimated velocity. Each offset component decays with the scalar Bollo kernel and is added to the live target. The rotation follows the shorter rotation-vector offset described by the rotation sampler. A nonpositive step or duration cannot define this transition.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation reads four supplied frames, computes the six offset channels and binds the decay settings once. Each sample uses its elapsed time and one target frame. It evaluates a fixed number of scalar decays, produces a fresh transform and retains no sample history.

# src/motion/AutoMovieEngineMotionSampling.ts#AutoMovieEngineMotionSampling.prepareInertialRotation

## @evidence contracts/development/common.md#meaningful-documentation

The declaration names the shared rotation frame, the two sample pairs, the positive time step and duration, the follow-through choice and the order of applying the offset to a target.

## @evidence contracts/development/implementation.md#principled-implementation

The source relative to the target supplies the shorter rotation vector at the cut. The difference of the one-sided rotation vectors over the common step supplies the estimated angular rate difference in that frame. The scalar quintic takes each component to zero, and the sampled offset is converted back to a unit quaternion and applied before the live target. A vanishing angle uses the identity offset.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation takes the three rotation-vector differences once and retains only the offset, its rate and decay settings. Each sample evaluates three scalar components and one quaternion composition from the supplied time and target, with no state update or other sample read.
