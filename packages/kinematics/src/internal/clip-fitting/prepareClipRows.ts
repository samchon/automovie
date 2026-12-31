import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";

import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import type { IClipFrame } from "./IClipFrame";
import type { IClipPose } from "./IClipPose";
import type { IClipPoseRate } from "./IClipPoseRate";
import type { IClipRow } from "./IClipRow";
import { joinClipRows } from "./joinClipRows";

/** The first of the four numbers of the root's attitude in an `IClipRow`. */
const TURN: number = 3;

/** Read the samples of a recording, and the cubics between two of them, as rows of the numbers that are written. */
export function prepareClipRows(
  frames: readonly IClipFrame[],
  poses: readonly IClipPose[],
  rates: readonly IClipPoseRate[],
): {
  /** One sample. */
  readonly sample: (index: number) => IClipRow;

  /** The cubics from one sample to another one, at a sample between them or at an end. */
  readonly join: (from: number, to: number, at: number) => IClipRow;
} {
  const known: Map<number, IClipRow> = new Map();
  const sample = (index: number): IClipRow => {
    let row: IClipRow | undefined = known.get(index);
    if (row === undefined) {
      const { root, values } = poses[index]!;
      const { travel, incomingTravel, turning, values: speeds } = rates[index]!;
      const turn = AutoMovieGeometryQuaternion.multiply({ ...AutoMovieGeometryVector3.scale(vectorAt(turning, 0), 0.5), w: 0 }, quaternionAt(root, TURN));
      const rowOf = (moves: Float64Array): Float64Array =>
        Float64Array.of(moves[0]!, moves[1]!, moves[2]!, turn.x, turn.y, turn.z, turn.w, ...speeds);
      const leaving: Float64Array = rowOf(travel);
      row = {
        numbers: Float64Array.of(...root, ...values),
        leaving,
        arriving: incomingTravel === undefined ? leaving : rowOf(incomingTravel),
      };
      known.set(index, row);
    }
    return row;
  };
  return {
    sample,
    join: (from, to, at) => {
      const start: number = frames[from]!.time;
      return joinClipRows(sample(from), sample(to), frames[to]!.time - start, frames[at]!.time - start);
    },
  };
}
