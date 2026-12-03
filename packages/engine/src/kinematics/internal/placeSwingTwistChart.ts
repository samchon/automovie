import type {
  IAutoMoviePreparedJointRotationFrame,
  IAutoMovieQuaternion,
  IAutoMovieSwingTwistBasis,
  IAutoMovieSwingTwistChartPosition,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineKinematics } from "../AutoMovieEngineKinematics";
import { AutoMovieEngineSwingTwistBasis } from "../AutoMovieEngineSwingTwistBasis";

/*
 * Invert a swing-twist disc coordinate through the original placed arithmetic.
 */
export namespace placeSwingTwistChart {
  /*
   * Prepare one unchanged joint and its region's radius for the rotation of a
   * disc coordinate and a twist.
   */
  export function prepare(
    joint: IAutoMoviePreparedJointRotationFrame,
    radius: IRadius,
  ): (place: IAutoMovieSwingTwistChartPosition) => IAutoMovieQuaternion {
    const basis: IAutoMovieSwingTwistBasis.IBasis = joint.swing;
    const aim: (target: IAutoMovieVector3) => IAutoMovieQuaternion =
      AutoMovieEngineMath.prepareRotationBetween(basis.u);
    const turn: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(basis.u);
    const direction: (
      swing: number,
      azimuthDegrees: number,
    ) => IAutoMovieVector3 =
      AutoMovieEngineSwingTwistBasis.prepareDirection(basis);
    const rigTwist: (clinical: number | null) => number | null =
      AutoMovieEngineKinematics.prepareToRigAngle(joint.frame?.twist);
    return (place: IAutoMovieSwingTwistChartPosition): IAutoMovieQuaternion => {
      const k: number = Math.hypot(place.x, place.y);
      const azimuth: number =
        k > 1e-12
          ? Math.atan2(place.y, place.x) * AutoMovieEngineSwingTwistBasis.DEG
          : 0;
      const aimed: IAutoMovieQuaternion = aim(
        direction(k * radius(azimuth), azimuth),
      );
      const angle: number = rigTwist(place.twist)!;
      return AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(aimed, turn(angle)),
      );
    };
  }
}

/*
 * The region's radius on a great circle of the joint, both prepared, at its
 * azimuth.
 */
type IRadius = (azimuth: number) => number;
