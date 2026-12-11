# src/motion/IAutoMovieMotionHumanBodyFitTypes.ts#IAutoMovieMotionHumanBodyFitTypes.IResult

## @evidence contracts/development/common.md#meaningful-documentation

The result reports the fitted posture and each constraint residual in target order. `bearing` contains the signed distance from the floor of each requested region's lowest displayed point, in millimetres. A null entry means the body has no shape for that region.

## @evidence contracts/development/design.md#principled-representation

The fitter records the exterior it already evaluated at its selected pose. A missing material witness is distinguished from a shape that exactly touches the floor.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Support admission consumes the requested floor residuals directly and can refuse a missing or distant contact without resolving the posture again.
