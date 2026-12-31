import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { quaternionAt } from "../frame-reading/quaternionAt";
import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import type { IClipPose } from "./IClipPose";
import type { IClipRow } from "./IClipRow";
import { followClipLeaders } from "./followClipLeaders";

/** Where the coordinates begin in an `IClipRow`. */
const VALUES: number = 7;

/** The pose that is played for a row: its attitude at unit length, and its followers where their laws have them. */
export function poseClipRow(
  rig: IAutoMovieResolvedRig,
  led: readonly ILedCoordinate[],
  { numbers }: IClipRow,
): IClipPose {
  const values: Float64Array = numbers.slice(VALUES);
  followClipLeaders(rig, led, values);
  const { x, y, z, w } = AutoMovieGeometryQuaternion.normalize(quaternionAt(numbers, 3));
  return { root: Float64Array.of(numbers[0]!, numbers[1]!, numbers[2]!, x, y, z, w), values };
}
