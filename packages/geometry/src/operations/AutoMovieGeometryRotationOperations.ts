import { ORDINARY_QUATERNION_SQUARED_MAX as internalORDINARY_QUATERNION_SQUARED_MAX } from "../internal/rotation/ORDINARY_QUATERNION_SQUARED_MAX";
import { ORDINARY_QUATERNION_SQUARED_MIN as internalORDINARY_QUATERNION_SQUARED_MIN } from "../internal/rotation/ORDINARY_QUATERNION_SQUARED_MIN";
import { aimPlane as internalAimPlane } from "../internal/rotation/aimPlane";
import { prepareShortestArcFrom as internalPrepareShortestArcFrom } from "../internal/rotation/prepareShortestArcFrom";
import { prepareSplitSwingTwist as internalPrepareSplitSwingTwist } from "../internal/rotation/prepareSplitSwingTwist";
import { prepareSwingTwistProjection as internalPrepareSwingTwistProjection } from "../internal/rotation/prepareSwingTwistProjection";
import { RAD2DEG as internalRAD2DEG } from "../internal/rotation/quaternion/RAD2DEG";
import { axisAngle as internalAxisAngle } from "../internal/rotation/quaternion/axisAngle";
import { quaternionNormalizationDivisor as internalQuaternionNormalizationDivisor } from "../internal/rotation/quaternionNormalizationDivisor";
import { rotationJacobianInverseCoefficient as internalRotationJacobianInverseCoefficient } from "../internal/rotation/rotationJacobianInverseCoefficient";
import { solveCirclePlane as internalSolveCirclePlane } from "../internal/rotation/rotationOperations/solveCirclePlane";
import { rotationVectorLog as internalRotationVectorLog } from "../internal/rotation/rotationVectorLog";
import { shortestArcBetween as internalShortestArcBetween } from "../internal/rotation/shortestArcBetween";

/** Shared rotation operations. */
export namespace AutoMovieGeometryRotationOperations {
  export const aimPlane = internalAimPlane;
  export const axisAngle = internalAxisAngle;
  export const ORDINARY_QUATERNION_SQUARED_MAX = internalORDINARY_QUATERNION_SQUARED_MAX;
  export const ORDINARY_QUATERNION_SQUARED_MIN = internalORDINARY_QUATERNION_SQUARED_MIN;
  export const prepareShortestArcFrom = internalPrepareShortestArcFrom;
  export const prepareSplitSwingTwist = internalPrepareSplitSwingTwist;
  export const prepareSwingTwistProjection = internalPrepareSwingTwistProjection;
  export const quaternionNormalizationDivisor = internalQuaternionNormalizationDivisor;
  export const RAD2DEG = internalRAD2DEG;
  export const rotationJacobianInverseCoefficient = internalRotationJacobianInverseCoefficient;
  export const rotationVectorLog = internalRotationVectorLog;
  export const shortestArcBetween = internalShortestArcBetween;
  export const solveCirclePlane = internalSolveCirclePlane;
}
