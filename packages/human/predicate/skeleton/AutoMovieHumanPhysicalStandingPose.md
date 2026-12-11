# src/skeleton/AutoMovieHumanPhysicalStandingPose.ts#AutoMovieHumanPhysicalStandingPose.fit

## @evidence contracts/development/common.md#meaningful-documentation

The fitted motor targets and metre residual appear in `value` on success. Failure carries the geometry condition and a measured residual when available.

## @evidence contracts/development/implementation.md#principled-implementation

The physical solver retains the original fit, axes, support and balance thresholds. Each refusal identifies the input or measurement that failed admission.

## @evidence contracts/development/implementation.md#efficient-algorithms

The existing bounded fit runs once. The result does not recompute the standing pose to describe failure.
