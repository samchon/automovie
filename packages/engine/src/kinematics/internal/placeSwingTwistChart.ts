import type {
  IAutoMovieAxisFrame,
  IAutoMoviePreparedJointRotationFrame,
  IAutoMoviePreparedJointRotationFrame,
  IAutoMoviePreparedJointRotationFrame,
  IAutoMovieQuaternion,
  IAutoMovieSwingTwistBasis,
  IAutoMovieSwingTwistChartPosition,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineRigAngle } from "../../rom/internal/AutoMovieEngineRigAngle";
import { AutoMovieEngineSwingTwistBasis } from "../AutoMovieEngineSwingTwistBasis";

/*
 * Invert a swing-twist disc coordinate through the original placed arithmetic.
 * Optional caller-owned state shares only unchanged frame/source/axis/affine
 * metadata for the actual prepared endpoint blender. A direct caller supplies
 * no state and keeps every original admission and ordinary numerical entry.
 */
export function placeSwingTwistChart(
  place: IAutoMovieSwingTwistChartPosition,
  joint: IAutoMoviePreparedJointRotationFrame,
  radius: IRadius,
  state?: IState,
): IAutoMovieQuaternion {
  const basis: IAutoMovieSwingTwistBasis.IBasis =
    state?.basis ?? AutoMovieEngineSwingTwistBasis.of(joint.axes);
  const k: number = Math.hypot(place.x, place.y);
  const azimuth: number =
    k > 1e-12
      ? Math.atan2(place.y, place.x) * AutoMovieEngineSwingTwistBasis.DEG
      : 0;
  const direction: IAutoMovieVector3 = AutoMovieEngineSwingTwistBasis.direction(
    basis,
    k * radius(joint, azimuth),
    azimuth,
  );
  const aimed: IAutoMovieQuaternion =
    state === undefined
      ? AutoMovieEngineMath.rotationBetween(basis.u, direction)
      : state.aim(direction);
  const angle: number =
    state === undefined
      ? AutoMovieEngineRigAngle.toRigAngle(place.twist, joint.frame?.twist)!
      : state.rig(place.twist, joint.frame?.twist)!;
  const turned: IAutoMovieQuaternion =
    state === undefined
      ? AutoMovieEngineQuaternion.fromAxisAngle(basis.u, angle)
      : state.turn(angle);
  return AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(aimed, turned),
  );
}

/*
 * Private numerical preparation for the actual fixed-endpoint chart blender.
 */
export namespace placeSwingTwistChart {
  /*
   * Release this reader with its fixed endpoint pair and unchanged rig.
   */
  export function prepare(
    joint: IAutoMoviePreparedJointRotationFrame,
    radius: IRadius,
  ): (place: IAutoMovieSwingTwistChartPosition) => IAutoMovieQuaternion {
    const basis: IAutoMovieSwingTwistBasis.IBasis =
      AutoMovieEngineSwingTwistBasis.of(joint.axes);
    const state: IState = {
      basis,
      aim: AutoMovieEngineMath.prepareRotationBetween(basis.u),
      turn: AutoMovieEngineQuaternion.prepareAxisAngle(basis.u),
      rig: AutoMovieEngineRigAngle.prepareToRigAngle(),
    };
    return (place: IAutoMovieSwingTwistChartPosition): IAutoMovieQuaternion =>
      placeSwingTwistChart(place, joint, radius, state);
  }
}

/*
 * Existing region-radius owner, passed without constructing a per-read closure.
 */
type IRadius = (
  joint: IAutoMoviePreparedJointRotationFrame,
  azimuth: number,
) => number;

/*
 * One fixed chart inversion's prepared scalar metadata.
 */
interface IState {
  /*
   * Admitted swing frame.
   */
  basis: IAutoMovieSwingTwistBasis.IBasis;

  /*
   * Source normalization of the swing axis.
   */
  aim: (target: IAutoMovieVector3) => IAutoMovieQuaternion;

  /*
   * Fixed twist axis.
   */
  turn: (angleDeg: number) => IAutoMovieQuaternion;

  /*
   * Fixed affine operands of the twist conversion.
   */
  rig: ( clinical: number | null, frame: IAutoMovieAxisFrame | undefined, ) => number | null;
}
