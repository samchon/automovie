import {
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The mean of rotation vectors, in degrees.
 *
 * Each vector is taken on the side that is nearer to the first one, because a turn and
 * the rest of its circle in the other direction are one attitude.
 *
 * @param weights Parts of the whole that sum to 1.
 */
export function meanClipTurn(
  turns: readonly IAutoMovieQuaternion[],
  weights: readonly number[],
): IAutoMovieVector3 {
  const vectors: readonly IAutoMovieVector3[] = turns.map((turn) =>
    AutoMovieGeometryRotationOperations.rotationVectorLog(turn),
  );
  const first: IAutoMovieVector3 = vectors[0]!;
  const sum: IAutoMovieVector3 = vectors.reduce<IAutoMovieVector3>(
    (whole, vector, index) => {
      const length: number = AutoMovieGeometryVector3.length(vector);
      const back: IAutoMovieVector3 = length > 0
        ? AutoMovieGeometryVector3.scale(vector, 1 - (2 * Math.PI) / length)
        : vector;
      return AutoMovieGeometryVector3.addScaled(
        whole,
        AutoMovieGeometryVector3.distance(back, first) < AutoMovieGeometryVector3.distance(vector, first) ? back : vector,
        weights[index]!,
      );
    },
    { x: 0, y: 0, z: 0 },
  );
  return { x: AutoMovieGeometryMath.degrees(sum.x), y: AutoMovieGeometryMath.degrees(sum.y), z: AutoMovieGeometryMath.degrees(sum.z) };
}
