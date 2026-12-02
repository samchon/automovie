# src/motion/AutoMovieEngineMotionSampling.ts#AutoMovieEngineMotionSampling.prepareCarriedRate

## @evidence contracts/development/common.md#meaningful-documentation

The declaration specifies the carry duration and elapsed clock in seconds, the factor's units, the endpoint values and derivative sides, the infinite limit and refusal on reading.

## @evidence contracts/development/implementation.md#principled-implementation

For finite duration `D` and normalized elapsed time `u`, the existing Hermite basis is `D u (1 - u)^3 (1 + 3u)`. Substituting unit initial velocity and zero for the other endpoint conditions into the ROS quintic gives the same polynomial. Its linear term at the cut is elapsed seconds and its quadratic term is zero. The cubic remaining share gives zero value, slope and acceleration at the end. The reader keeps elapsed seconds as `D u` and computes the remaining share from `D - t` to preserve small elapsed times and the taper near the end. An infinite duration keeps the remaining share at one. [Original carried rate basis](https://github.com/samchon/automovie/blob/7c7029e77e65daa2ff3ae52204a5a184b3fab9f8/packages/engine/src/motion/internal/carriedRate.ts) · [ROS quintic coefficients](https://github.com/ros-controls/ros_controllers/blob/c2348e85abf35cf33cf654a84d61db206abe9a73/joint_trajectory_controller/include/trajectory_interface/quintic_spline_segment.h#L301-L330)

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation binds the duration and chooses the finite, infinite or deferred-refusal reader once. Each read uses only its elapsed seconds and the bound clock. It evaluates a fixed number of scalar operations and keeps no sample history.

# src/motion/AutoMovieEngineMotionSampling.ts#AutoMovieEngineMotionSampling.carriedRatePeak

## @evidence contracts/development/common.md#meaningful-documentation

The declaration gives the normalization by the finite carry duration and the peak's location within it.

## @evidence contracts/development/implementation.md#principled-implementation

The normalized velocity basis has derivative `(1 - u)^2 (1 + 5u) (1 - 3u)`. Its sign changes from positive to negative at `u = 1/3`, where the basis is `16/81`.

## @evidence contracts/development/implementation.md#efficient-algorithms

The method returns the same derived scalar for every duration. It reads and stores no caller state.

# src/motion/AutoMovieEngineMotionSampling.ts#AutoMovieEngineMotionSampling.prepareCarriedAcceleration

## @evidence contracts/development/common.md#meaningful-documentation

The declaration specifies the carry duration and elapsed clock in seconds, the factor's units, the endpoint values and derivative sides, the infinite limit and refusal on reading.

## @evidence contracts/development/implementation.md#principled-implementation

For finite duration `D` and normalized elapsed time `u`, the existing Hermite basis is `D^2 u^2 (1 - u)^3 / 2`. Substituting unit initial acceleration and zero for the other endpoint conditions into the ROS quintic gives the same polynomial. The leading term at the cut is half the squared elapsed seconds, giving unit initial acceleration. The cubic remaining share gives zero value, slope and acceleration at the end. The calculation distributes the remaining share across both elapsed factors before multiplying them. The final result can therefore be representable even when the squared duration or squared elapsed time overflows. With infinite duration the share is one. [Original carried acceleration basis](https://github.com/samchon/automovie/blob/7c7029e77e65daa2ff3ae52204a5a184b3fab9f8/packages/engine/src/motion/internal/carriedAcceleration.ts) · [ROS quintic coefficients](https://github.com/ros-controls/ros_controllers/blob/c2348e85abf35cf33cf654a84d61db206abe9a73/joint_trajectory_controller/include/trajectory_interface/quintic_spline_segment.h#L301-L330)

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation binds the duration and chooses the finite, infinite or deferred-refusal reader once. Each read computes the clock share once, then evaluates a fixed number of scalar operations without retaining its result.

# src/motion/AutoMovieEngineMotionSampling.ts#AutoMovieEngineMotionSampling.carriedAccelerationPeak

## @evidence contracts/development/common.md#meaningful-documentation

The declaration gives the normalization by the squared finite carry duration and the peak's location within it.

## @evidence contracts/development/implementation.md#principled-implementation

The normalized acceleration basis has derivative `u (1 - u)^2 (2 - 5u) / 2`. Its sign changes from positive to negative at `u = 2/5`, where the basis is `54/3125`.

## @evidence contracts/development/implementation.md#efficient-algorithms

The method returns the same derived scalar for every duration. It reads and stores no caller state.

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
