import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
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
import type { prepareClipNeighbours } from "./prepareClipNeighbours";
import { weighClipNeighbours } from "./weighClipNeighbours";

/**
 * How fast the rig changes at one sample. A recording that repeats has equal rates at both ends.
 *
 * @param sides For each coordinate, use the samples before an ending contact (`-1`) or
 *   after a starting one (`1`). Where both meet (`0`), keep the centered rate.
 */
export function measurePoseRate(
  frames: readonly IClipFrame[],
  poses: readonly IClipPose[],
  index: number,
  repeats: boolean,
  sides?: ReadonlyMap<number, -1 | 0 | 1>,
  keys?: ReturnType<typeof prepareClipNeighbours>,
  native?: Float64Array,
  analytic?: ReadonlySet<number>,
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
  const travel = native ? undefined : neighbours.reduce<IAutoMovieVector3>(
    (sum, { index: there, from }, order) => {
      const moved: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
        vectorAt(poses[there]!.root, 0),
        vectorAt(poses[from]!.root, 0),
      );
      // Over the seam the way goes on from the attitude that the pass has reached.
      return AutoMovieGeometryVector3.addScaled(
        sum,
        from === index
          ? moved
          : AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.multiply(turn(index), AutoMovieGeometryQuaternion.inverse(turn(from))), moved),
        weights[order]!,
      );
    },
    { x: 0, y: 0, z: 0 },
  );
  const turning: IAutoMovieVector3 = measureClipTurning(
    turn,
    index,
    neighbours,
    weights,
  );
  const width: number = poses[index]!.values.length;
  // A native channel already has a derivative. For a sided coordinate
  // compute only the requested stencil, never the discarded centered one.
  const selected = !!sides?.size || !!analytic?.size;
  const values = selected ? new Float64Array(width) : measureClipRate(
    (at) => poses[at]!.values,
    width,
    neighbours,
    weights,
  );
  if (selected && analytic?.size !== width) {
    let leftNeighbours: readonly IClipNeighbour[] | null = null;
    let leftWeights: readonly number[] | null = null;
    let rightNeighbours: readonly IClipNeighbour[] | null = null;
    let rightWeights: readonly number[] | null = null;
    const rateOf = (
      coordinate: number,
      sideNeighbours: readonly IClipNeighbour[],
      sideWeights: readonly number[],
    ): number => {
      let sum: number = 0;
      for (let order: number = 0; order < sideNeighbours.length; ++order) {
        const { index: there, from } = sideNeighbours[order]!;
        sum +=
          sideWeights[order]! *
          (poses[there]!.values[coordinate]! - poses[from]!.values[coordinate]!);
      }
      return sum;
    };
    for (let coordinate = 0; coordinate < width; ++coordinate) {
      if (analytic?.has(coordinate)) continue;
      const side = sides?.get(coordinate);
      if (side === -1) {
        if (leftNeighbours === null) {
          leftNeighbours = findClipNeighbours(frames, index, repeats, -1, keys);
          leftWeights = weighClipNeighbours(leftNeighbours);
        }
        values[coordinate] = rateOf(coordinate, leftNeighbours, leftWeights!);
      } else if (side === 1) {
        if (rightNeighbours === null) {
          rightNeighbours = findClipNeighbours(frames, index, repeats, 1, keys);
          rightWeights = weighClipNeighbours(rightNeighbours);
        }
        values[coordinate] = rateOf(coordinate, rightNeighbours, rightWeights!);
      } else values[coordinate] = rateOf(coordinate, neighbours, weights);
    }
  }
  return {
    travel: travel ? Float64Array.of(travel.x, travel.y, travel.z) : native!,
    turning: Float64Array.of(turning.x, turning.y, turning.z),
    values,
  };
}
