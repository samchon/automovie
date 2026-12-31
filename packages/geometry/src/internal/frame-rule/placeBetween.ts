import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { averageRotationsChordal } from "../rotation/averageRotationsChordal";
import { multiply, rotateVector } from "../rotation/quaternion";
import { addScaled, scale } from "../vectors/vector3";
import type { IFramePlace } from "./IFramePlace";
import type { IRuledFrame } from "./IRuledFrame";
import { relayFrames } from "./relayFrames";

/**
 * Place a frame at the weighted mean of others, which carry it by their weights.
 *
 * With `B` the turn from the mean attitude to one member, the nearest rotation
 * keeps `sum(w B)` symmetric. Its change gives the turning speed of the mean:
 * `K(sum(w B)) spin = sum(w K(B) spin of the member)` with
 * `K(B) = trace(B) 1 - B`.
 *
 * @param weights One for each member, 0 or more, not all 0.
 * @reference Moakher (2002), "Means and Averaging in the Group of Rotations",
 *   SIAM J. Matrix Anal. Appl. 24(1); Hartley, Trumpf, Dai & Li (2013),
 *   "Rotation Averaging", IJCV 103 (weighted chordal L2 mean on SO(3) and its
 *   first-order Lie-algebraic angular velocity map).
 */
export function placeBetween(
  members: readonly IFramePlace[],
  weights: readonly number[],
): IRuledFrame {
  const total: number = weights.reduce(
    (sum: number, weight: number): number => sum + weight,
    0,
  );
  const shares: readonly number[] = weights.map(
    (weight: number): number => weight / total,
  );
  const attitudes = members.map(({ at }) => at.rotation);
  const rotation: IAutoMovieQuaternion | null = averageRotationsChordal(attitudes, weights);
  const position: IAutoMovieVector3 = members.reduce(
    (mean: IAutoMovieVector3, { at }: IFramePlace, member: number) =>
      addScaled(mean, at.position, shares[member]!),
    { x: 0, y: 0, z: 0 },
  );
  if (rotation === null) {
    const chosen: number = weights.indexOf(Math.max(...weights));
    return {
      value: relayFrames(
        { position, rotation: members[chosen]!.at.rotation },
        members.map((of: IFramePlace, member: number) => ({
          of,
          rule: ({ linear, angular }: IFramePlace.ITwist) => ({
            linear: scale(linear, shares[member]!),
            angular: member === chosen ? angular : { x: 0, y: 0, z: 0 },
          }),
        })),
      ),
      shares,
      doubt: "attitudes-apart",
    };
  }
  // Position-only reads never need the angular derivative. A velocity
  // and all six columns per link share one set of maps on this frame.
  const factors = weights.slice();
  let combined: readonly Float64Array[] | undefined;
  const maps = (): readonly Float64Array[] => {
    const { x, y, z, w } = rotation;
    const back: IAutoMovieQuaternion = { x: -x, y: -y, z: -z, w };
    // K of each member's turn against the mean, by rows, with its weight.
    const changes: readonly Float64Array[] = attitudes.map((attitude, member) => {
      const turn: IAutoMovieQuaternion = multiply(attitude, back);
      const a: IAutoMovieVector3 = rotateVector(turn, { x: 1, y: 0, z: 0 });
      const b: IAutoMovieVector3 = rotateVector(turn, { x: 0, y: 1, z: 0 });
      const c: IAutoMovieVector3 = rotateVector(turn, { x: 0, y: 0, z: 1 });
      return Float64Array.of(
        b.y + c.z,
        -b.x,
        -c.x,
        -a.y,
        a.x + c.z,
        -c.y,
        -a.z,
        -b.z,
        a.x + b.y,
      ).map((entry: number): number => entry * factors[member]!);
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
    const size: number =
      sum[0]! * inverse[0]! + sum[1]! * inverse[3]! + sum[2]! * inverse[6]!;
    const invSize: number = 1 / size;
    // Precompute the single 3x3 map (1 / size) * inverse * changes[member] once per member.
    return changes.map((c: Float64Array) => {
      const out: Float64Array = new Float64Array(9);
      for (let row: number = 0; row < 3; ++row) {
        const i0: number = inverse[3 * row]!;
        const i1: number = inverse[3 * row + 1]!;
        const i2: number = inverse[3 * row + 2]!;
        for (let col: number = 0; col < 3; ++col)
          out[3 * row + col] =
            (i0 * c[col]! + i1 * c[3 + col]! + i2 * c[6 + col]!) * invSize;
      }
      return out;
    });
  };
  const apply = (
    matrix: Float64Array,
    { x: a, y: b, z: c }: IAutoMovieVector3,
  ): IAutoMovieVector3 => ({
    x: matrix[0]! * a + matrix[1]! * b + matrix[2]! * c,
    y: matrix[3]! * a + matrix[4]! * b + matrix[5]! * c,
    z: matrix[6]! * a + matrix[7]! * b + matrix[8]! * c,
  });
  return {
    value: relayFrames(
      { position, rotation },
      members.map((of: IFramePlace, member: number) => ({
        of,
        rule: ({ linear, angular }: IFramePlace.ITwist) => ({
          linear: scale(linear, shares[member]!),
          angular: apply((combined ??= maps())[member]!, angular),
        }),
      })),
    ),
    shares,
    doubt: null,
  };
}
