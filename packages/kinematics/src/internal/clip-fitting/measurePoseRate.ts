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
 * Uses shape-limited Hermite and endpoint secant slopes so root travel and joint rates do not
 * overshoot across plateaus or steps.
 *
 * @reference [ajian-motion](https://github.com/Ajian-Motion/ajian-motion): shape-limited Hermite and endpoint secant slopes.
 */
export function measurePoseRate(
  frames: readonly IClipFrame[],
  poses: readonly IClipPose[],
  index: number,
  repeats: boolean,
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
  const deltas: readonly IAutoMovieVector3[] = neighbours.map(
    ({ index: there, from }): IAutoMovieVector3 => {
      const moved: IAutoMovieVector3 = V.subtract(
        vectorAt(poses[there]!.root, 0),
        vectorAt(poses[from]!.root, 0),
      );
      // Over the seam the way goes on from the attitude that the pass has reached.
      return from === index
        ? moved
        : Q.rotateVector(Q.multiply(turn(index), Q.inverse(turn(from))), moved);
    },
  );
  const travel: Float64Array = limitVectorRate(deltas, neighbours);
  const turning: IAutoMovieVector3 = measureClipTurning(
    turn,
    index,
    neighbours,
  );
  return {
    travel,
    turning: Float64Array.of(turning.x, turning.y, turning.z),
    values: measureClipRate(
      (at) => poses[at]!.values,
      poses[index]!.values.length,
      neighbours,
    ),
  };
}

/** Shape-limited per-axis rate of a 3D vector from its neighbour displacements. */
function limitVectorRate(
  deltas: readonly IAutoMovieVector3[],
  neighbours: readonly IClipNeighbour[],
): Float64Array {
  if (neighbours.length === 0) return new Float64Array(3);
  if (neighbours.length === 1) {
    const inv: number = 1 / neighbours[0]!.seconds;
    const d: IAutoMovieVector3 = deltas[0]!;
    return Float64Array.of(d.x * inv, d.y * inv, d.z * inv);
  }
  const [n0, n1] = neighbours as readonly [IClipNeighbour, IClipNeighbour];
  const [d0, d1] = deltas as readonly [IAutoMovieVector3, IAutoMovieVector3];
  const h0: number = n0.seconds;
  const h1: number = n1.seconds;
  const out: Float64Array = new Float64Array(3);
  const axes = ["x", "y", "z"] as const;
  if (h0 < 0 && h1 > 0) {
    const hL: number = -h0;
    const hR: number = h1;
    const w1: number = 2 * hR + hL;
    const w2: number = hR + 2 * hL;
    const wSum: number = w1 + w2;
    const invL: number = 1 / h0;
    const invR: number = 1 / h1;
    for (let i: number = 0; i < 3; ++i) {
      const axis = axes[i]!;
      const sL: number = d0[axis] * invL;
      const sR: number = d1[axis] * invR;
      out[i] = sL * sR <= 0 ? 0 : wSum / (w1 / sL + w2 / sR);
    }
    return out;
  }
  const [w0, w1] = weighClipNeighbours(neighbours) as readonly [number, number];
  const inv0: number = 1 / h0;
  for (let i: number = 0; i < 3; ++i) {
    const axis = axes[i]!;
    const m: number = w0 * d0[axis] + w1 * d1[axis];
    const s0: number = d0[axis] * inv0;
    out[i] = m * s0 <= 0 ? 0 : Math.abs(m) > 3 * Math.abs(s0) ? 3 * s0 : m;
  }
  return out;
}
