import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanMountRider,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Continue the angular tangent briefly through approach or recovery.
 * Parameter radius: The radius of the declared rim in metres.
 * Parameter rate: The boundary angular rate in radians per second.
 * Parameter span: The positive duration over which the continuation fades, in
 * seconds.
 * Returns: The continuation of a boundary contact placed in the chair's
 * current world frame, at a signed time from the boundary: contact goals with
 * the carried radial and tangential directions.
 */
export function prepareHandrimMaterialTransferAdvance(
  radius: number,
  rate: number,
  span: number,
): (
  grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
  t: number,
) => IAutoMovieMotionHumanMountRider.IHoldGrip {
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (
    grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
    t: number,
  ): IAutoMovieMotionHumanMountRider.IHoldGrip => {
    const u: number = Math.min(1, Math.abs(t) / span);
    const lead: number = t * (1 - share(u));
    if (lead === 0 || rate === 0) return grip;

    const rotation: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(
        AutoMovieEngineVector3.cross(grip.normal, grip.axis!),
      )((lead * rate) / AutoMovieEngineQuaternion.DEG2RAD);
    const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      grip.normal,
    );
    return {
      ...grip,
      point: AutoMovieEngineVector3.add(
        grip.point,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.subtract(normal, grip.normal),
          radius,
        ),
      ),
      normal,
      axis: AutoMovieEngineQuaternion.rotateVector(rotation, grip.axis!),
    };
  };
}
