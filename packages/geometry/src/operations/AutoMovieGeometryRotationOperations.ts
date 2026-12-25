/**
 * Shared rotation operations.
 *
 * @module
 */
export { ORDINARY_QUATERNION_SQUARED_MAX } from "../internal/rotation/ORDINARY_QUATERNION_SQUARED_MAX";
export { ORDINARY_QUATERNION_SQUARED_MIN } from "../internal/rotation/ORDINARY_QUATERNION_SQUARED_MIN";
export { aimPlane } from "../internal/rotation/aimPlane";
export { prepareShortestArcFrom } from "../internal/rotation/prepareShortestArcFrom";
export { prepareSplitSwingTwist } from "../internal/rotation/prepareSplitSwingTwist";
export { prepareSwingTwistProjection } from "../internal/rotation/prepareSwingTwistProjection";
export { RAD2DEG } from "../internal/rotation/quaternion/RAD2DEG";
export { axisAngle } from "../internal/rotation/quaternion/axisAngle";
export { quaternionNormalizationDivisor } from "../internal/rotation/quaternionNormalizationDivisor";
export { rotationJacobianInverseCoefficient } from "../internal/rotation/rotationJacobianInverseCoefficient";
export { solveCirclePlane } from "../internal/rotation/rotationOperations/solveCirclePlane";
export { rotationVectorLog } from "../internal/rotation/rotationVectorLog";
export { shortestArcBetween } from "../internal/rotation/shortestArcBetween";
