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

# src/motion/AutoMovieEngineMotionSampling.ts#AutoMovieEngineMotionSampling.prepareSampleJointAngle

## @evidence contracts/development/common.md#meaningful-documentation

The reader takes clip-local seconds and returns degrees for one selected bone and axis of an admitted motion. An unauthored axis returns zero to match the shot predicate's rest-angle convention.

## @evidence contracts/development/implementation.md#principled-implementation

The pose sampler's clock, segment search, easing and scalar axis interpolation determine the result. Held endpoints use the first matching joint record because a held pose borrows its key's joint order. Interior interpolation uses the last record of the bone at either key, as full pose interpolation does. A null axis contributes zero when its neighbour is authored.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation scans each key's joints once for the requested bone and retains one pair of scalar endpoint and interior values per key. Each read performs the clip's ordinary segment search and only the easing and interpolation of the selected angle. The reader retains no sample history.
