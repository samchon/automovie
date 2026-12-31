import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPlaceState } from "./IPlaceState";
import { readCurveFrame } from "./readCurveFrame";

const NOTHING: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Read a place and an attitude from their curves, or say why there is none.
 *
 * What has no curve stays at the origin or unturned.
 */
export function readPlace(
  place: IAutoMovieStagedCurve | null,
  attitude: IAutoMovieStagedCurve | null,
  second: number,
  side: AutoMovieCompilerSide,
): IPlaceState | string;
export function readPlace(
  place: IAutoMovieStagedCurve | null,
  attitude: IAutoMovieStagedCurve | null,
  second: number,
  side: AutoMovieCompilerSide,
  speeds: boolean,
): IPlaceState | IFrameOnly | string;
export function readPlace(
  place: IAutoMovieStagedCurve | null,
  attitude: IAutoMovieStagedCurve | null,
  second: number,
  side: AutoMovieCompilerSide,
  speeds = true,
): IPlaceState | IFrameOnly | string {
  if (!place && !attitude)
    return {
      at: { position: NOTHING, rotation: AutoMovieGeometryQuaternion.identity() },
      velocity: speeds ? { linear: NOTHING, angular: NOTHING } : null,
    };
  const { at, size, change } = readCurveFrame(place, attitude, second, side, speeds);
  if (size === 0) return "The curve of its attitude passes 0.";
  if (!change) return { at, velocity: null };
  const linear = { x: change[0]!, y: change[1]!, z: change[2]! };
  if (!attitude) return { at, velocity: { linear, angular: NOTHING } };

  // Only the component of the rate tangent to the unit quaternion turns the frame.
  const turn: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
    { x: change[3]! / size, y: change[4]! / size, z: change[5]! / size, w: change[6]! / size },
    AutoMovieGeometryQuaternion.inverse(at.rotation),
  );
  return {
    at,
    velocity: {
      linear,
      angular: AutoMovieGeometryVector3.scale(turn, 2 * AutoMovieGeometryMath.degrees(1)),
    },
  };
}

interface IFrameOnly {
  readonly at: IPlaceState["at"];
  readonly velocity: null;
}
