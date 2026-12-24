import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFramePlace } from "./IFramePlace";
import { assumeFrame } from "./assumeFrame";
import { relayFrames } from "./relayFrames";

/**
 * Place a frame at the weighted mean of others.
 *
 * With `B` the turn from the mean attitude to one member, the nearest rotation keeps
 * `sum(w B)` symmetric. Its change gives the turning speed of the mean:
 * `K(sum(w B)) spin = sum(w K(B) spin of the member)` with `K(B) = trace(B) 1 - B`.
 *
 * Where no single rotation is nearest, the attitude is that of the member with the greatest
 * weight, the first one of several, and this is told.
 */
export function placeBetween(
  members: readonly IFramePlace[],
  weights: readonly number[],
): IAutoMovieStagingResult<IFramePlace> {
  const total: number = weights.reduce(
    (sum: number, weight: number): number => sum + weight,
    0,
  );
  const rotation: IAutoMovieQuaternion | null = AutoMovieGeometryQuaternion.averageRotationsChordal(
    members.map(({ at }) => at.rotation),
    weights,
  );
  const position: IAutoMovieVector3 = members.reduce(
    (
      mean: IAutoMovieVector3,
      { at }: IFramePlace,
      member: number,
    ): IAutoMovieVector3 =>
      AutoMovieGeometryVector3.addScaled(
        mean,
        at.position,
        weights[member]! / total,
      ),
    { x: 0, y: 0, z: 0 },
  );
  if (rotation === null) {
    const chosen: number = weights.indexOf(Math.max(...weights));
    return assumeFrame(
      relayFrames(
        { position, rotation: members[chosen]!.at.rotation },
        members.map((of: IFramePlace, member: number) => ({
          of,
          rule: ({ linear, angular }: IFramePlace.ITwist): IFramePlace.ITwist => ({
            linear: AutoMovieGeometryVector3.scale(
              linear,
              weights[member]! / total,
            ),
            angular: member === chosen ? angular : { x: 0, y: 0, z: 0 },
          }),
        })),
      ),
      total,
      "Weights and attitudes with one nearest rotation",
      "The attitudes of a frame between others lie so far apart that no single rotation is nearest to all of them, and that of the frame with the greatest weight is taken.",
      "Give one of them more weight, or name frames that are turned less against each other.",
    );
  }
  const { x, y, z, w } = rotation;
  const back: IAutoMovieQuaternion = { x: -x, y: -y, z: -z, w };
  // K of each member's turn against the mean, by rows, with its weight.
  const changes: readonly Float64Array[] = members.map((
    { at },
    member: number,
  ): Float64Array => {
    const turn: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(at.rotation, back);
    const columns: readonly IAutoMovieVector3[] = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }]
      .map((axis: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieGeometryQuaternion.rotateVector(turn, axis));
    const [a, b, c] = [columns[0]!, columns[1]!, columns[2]!];
    return Float64Array.of(b.y + c.z, -b.x, -c.x, -a.y, a.x + c.z, -c.y, -a.z, -b.z, a.x + b.y).map((
      entry: number,
    ): number => entry * weights[member]!);
  });
  const sum: Float64Array = new Float64Array(9);
  for (const change of changes)
    for (let entry: number = 0; entry < 9; ++entry)
    sum[entry] = sum[entry]! + change[entry]!;
  // It is symmetric and positive wherever the nearest rotation is the only one.
  const inverse: Float64Array = Float64Array.of(
    sum[4]! * sum[8]! - sum[5]! * sum[7]!,
    sum[2]! * sum[7]! - sum[1]! * sum[8]!,
    sum[1]! * sum[5]! - sum[2]! * sum[4]!,
    sum[5]! * sum[6]! - sum[3]! * sum[8]!,
    sum[0]! * sum[8]! - sum[2]! * sum[6]!,
    sum[2]! * sum[3]! - sum[0]! * sum[5]!,
    sum[3]! * sum[7]! - sum[4]! * sum[6]!,
    sum[1]! * sum[6]! - sum[0]! * sum[7]!,
    sum[0]! * sum[4]! - sum[1]! * sum[3]!,
  );
  const size: number = sum[0]! * inverse[0]! +
    sum[1]! * inverse[3]! +
    sum[2]! * inverse[6]!;
  const apply = (
    matrix: Float64Array,
    { x: a, y: b, z: c }: IAutoMovieVector3,
  ): IAutoMovieVector3 => ({
    x: matrix[0]! * a + matrix[1]! * b + matrix[2]! * c,
    y: matrix[3]! * a + matrix[4]! * b + matrix[5]! * c,
    z: matrix[6]! * a + matrix[7]! * b + matrix[8]! * c,
  });
  return {
    success: true,
    value: relayFrames(
      { position, rotation },
      members.map((of: IFramePlace, member: number) => ({
        of,
        rule: ({ linear, angular }: IFramePlace.ITwist): IFramePlace.ITwist => ({
          linear: AutoMovieGeometryVector3.scale(
            linear,
            weights[member]! / total,
          ),
          angular: AutoMovieGeometryVector3.scale(
            apply(inverse, apply(changes[member]!, angular)),
            1 / size,
          ),
        }),
      })),
    ),
  };
}
