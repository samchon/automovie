import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import type { IClipFrame } from "./IClipFrame";
import type { IClipNeighbour } from "./IClipNeighbour";
import type { IClipPose } from "./IClipPose";
import type { IClipPoseRate } from "./IClipPoseRate";
import { findClipNeighbours } from "./findClipNeighbours";
import { measureClipRate } from "./measureClipRate";
import { measureClipTurning } from "./measureClipTurning";
import { weighClipNeighbours } from "./weighClipNeighbours";

/**
 * How fast the rig changes at one sample. A recording that repeats has equal rates at both ends.
 *
 * @param sides Optional per-coordinate stance-side stencil direction (`-1` ending stance, `1`
 *   beginning stance) so coordinates on a contact chain do not straddle a touchdown/liftoff
 *   curvature jump.
 */
export function measurePoseRate(
  frames: readonly IClipFrame[],
  poses: readonly IClipPose[],
  index: number,
  repeats: boolean,
  sides?: ReadonlyMap<number, -1 | 1>,
  keys?: ReadonlySet<number>,
): IClipPoseRate {
  const neighbours: readonly IClipNeighbour[] = findClipNeighbours(
    frames,
    index,
    repeats,
  );
  const turn = (at: number): IAutoMovieQuaternion => quaternionAt(
    poses[at]!.root,
    3,
  );
  const weights: readonly number[] = weighClipNeighbours(neighbours);
  const travel: IAutoMovieVector3 = neighbours.reduce<IAutoMovieVector3>(
    (sum, { index: there, from }, order) => {
      const moved: IAutoMovieVector3 = V.subtract(
        vectorAt(poses[there]!.root, 0),
        vectorAt(poses[from]!.root, 0),
      );
      // Over the seam the way goes on from the attitude that the pass has reached.
      return V.addScaled(
        sum,
        from === index
          ? moved
          : Q.rotateVector(Q.multiply(turn(index), Q.inverse(turn(from))), moved),
        weights[order]!,
      );
    },
    { x: 0, y: 0, z: 0 },
  );
  const turning: IAutoMovieVector3 = measureClipTurning(
    turn,
    index,
    neighbours,
  );
  const width: number = poses[index]!.values.length;
  const values: Float64Array = measureClipRate(
    (at) => poses[at]!.values,
    width,
    neighbours,
  );
  if (sides !== undefined && sides.size > 0) {
    let left: Float64Array | null = null;
    let right: Float64Array | null = null;
    for (const [coordinate, side] of sides) {
      if (side === -1) {
        left ??= measureClipRate(
          (at) => poses[at]!.values,
          width,
          findClipNeighbours(frames, index, repeats, -1, keys),
        );
        values[coordinate] = left[coordinate]!;
      } else {
        right ??= measureClipRate(
          (at) => poses[at]!.values,
          width,
          findClipNeighbours(frames, index, repeats, 1, keys),
        );
        values[coordinate] = right[coordinate]!;
      }
    }
  }
  return {
    travel: Float64Array.of(travel.x, travel.y, travel.z),
    turning: Float64Array.of(turning.x, turning.y, turning.z),
    values,
  };
}
