import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryRotationVectorOperations } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { ITrackEnd } from "../motion-measuring/ITrackEnd";
import type { IRollingState } from "./IRollingState";

const WHOLE: number = 2 * Math.PI;

/**
 * The attitude of a round side with what its rolling has added, in the axes of the flat one.
 *
 * @param rolls Unit axis in its own frame about which its site rolls, or `null`.
 */
export function turnRound({ axes }: Pick<ITrackEnd, "axes">, rolls: IAutoMovieVector3 | null, { turn, spin: [x, y, z, w] }: IRollingState): IAutoMovieQuaternion {
  const axis = (at: number): IAutoMovieVector3 => ({ x: axes[at]!, y: axes[at + 1]!, z: axes[at + 2]! });
  const { multiply, normalize } = AutoMovieGeometryQuaternion;
  const before: IAutoMovieQuaternion = multiply(normalize({ x, y, z, w }), AutoMovieGeometryMath.quaternionFromBasis(axis(0), axis(3), axis(6)));
  if (rolls === null) return normalize(before);
  const left: number = turn - WHOLE * Math.round(turn / WHOLE);
  const own: Float64Array = new Float64Array(4);
  AutoMovieGeometryRotationVectorOperations.turnOfVector(left * rolls.x, left * rolls.y, left * rolls.z, own, 0);
  return normalize(multiply(before, { x: own[0]!, y: own[1]!, z: own[2]!, w: own[3]! }));
}
