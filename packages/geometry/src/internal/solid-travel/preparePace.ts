import type { IAutoMovieQuaternion } from "@automovie/interface";

import { adjacentFloat64, hypotBinary64 } from "../binary64/binary64Operations";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { vectorOfTurn } from "../rotation-vector/vectorOfTurn";
import { inverse, multiply } from "../rotation/quaternion";
import { prepareArc } from "../rotation/quaternion/prepareArc";
import type { ITraveller } from "./ITraveller";
import { VECTOR_ERROR } from "./VECTOR_ERROR";
import { prepareArcRotation } from "./prepareArcRotation";

/** Prepare the even turn from one stop to the next once for all seconds between them. */
export function preparePace(from: ITraveller.IStop, to: ITraveller.IStop): IPace {
  const angle: number = bound();
  const vector: Float64Array = new Float64Array(3);
  let isTold: boolean = true;
  if (angle > 0) {
    const { x, y, z, w } = multiply(to.rotation, inverse(from.rotation));
    vectorOfTurn(x, y, z, w, vector, 0);
    isTold = Math.abs(w) > HALF_TURN;
  }
  const seconds: number = to.time - from.time;
  const duration: number = seconds === Infinity ? Number.MAX_VALUE : adjacentFloat64(seconds, false);
  let arc: ReturnType<typeof prepareArcRotation> | undefined;
  let near: ReturnType<typeof prepareArc> | undefined;
  return {
    from,
    to,
    vector: isTold ? vector : null,
    angularSpeed: angle === 0 ? 0 : duration > 0
      ? up(Math.min(angle, up(hypotBinary64(vector[0]!, vector[1]!, vector[2]!) + VECTOR_ERROR)) / duration)
      : Infinity,
    place: (time) => angle === 0 ? from.rotation : (arc ??= prepareArcRotation(from, to))(time),
    glance: (share) => angle === 0 ? from.rotation : (near ??= prepareArc(from.rotation, to.rotation))(share),
  };

  /**
   * The shorter rotation is 4 asin(chord/2) <= pi * chord. Both stored
   * quaternion norms exceed 1/2, so projecting to the unit sphere increases
   * their distance by at most two. Bound the chord before any rounded
   * Hamilton products can cancel a turn. Its four parts add up to as much
   * as twice its length, so for all but the shortest turns the rotation
   * vector with its error is the lower bound.
   */
  function bound(): number {
    let same: number = 0;
    let opposite: number = 0;
    for (const key of ["x", "y", "z", "w"] as const) {
      const a: number = from.rotation[key];
      const b: number = to.rotation[key];
      if (a !== b) same = up(same + up(Math.abs(a - b)));
      if (a !== -b) opposite = up(opposite + up(Math.abs(a + b)));
    }
    return Math.min(up(Math.PI), 8 * Math.min(same, opposite));
  }

  function up(value: number): number {
    return value >= Number.MAX_VALUE ? Infinity : adjacentFloat64(value, true);
  }
}

interface IPace {
  readonly from: ITraveller.IStop;
  readonly to: ITraveller.IStop;
  /** Rotation vector of the whole turn in the common frame, null where binary64 cannot tell the shorter way. */
  readonly vector: Float64Array | null;
  /** Upper bound in radians per second. */
  readonly angularSpeed: number;
  /** The orientation at a second, within `arcError`. */
  place(time: number): IAutoMovieQuaternion;
  /** The orientation at a share of the pace in binary64. */
  glance(share: number): IAutoMovieQuaternion;
}

/** Cosine of half a turn below which rounding could choose the other hemisphere. */
const HALF_TURN: number = powerOfTwo(-40);
