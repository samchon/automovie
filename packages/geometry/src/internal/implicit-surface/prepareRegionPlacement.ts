import type {
  IAutoMovieImplicitRegion,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { inverse } from "../rotation/quaternion/inverse";
import { multiply } from "../rotation/quaternion/multiply";
import type { IRegionPlacement } from "./IRegionPlacement";

/**
 * Prepare to carry the fields of a contact rigidly by the links of a pose, each with a box that
 * holds its support.
 *
 * @param carriers The link of each region, as an index into the links at rest and in the pose.
 */
export function prepareRegionPlacement(
  { regions, carriers, restBones }: {
    readonly regions: readonly Pick<IAutoMovieImplicitRegion, "bounds">[];
    readonly carriers: ArrayLike<number>;
    readonly restBones: readonly IAutoMovieResolvedBone[];
  },
): IRegionPlacement {
  const turns: Float64Array = new Float64Array(9 * regions.length);
  const shifts: Float64Array = new Float64Array(3 * regions.length);
  const bounds: Float64Array = new Float64Array(6 * regions.length);
  const backs: IAutoMovieQuaternion[] = [];
  return { turns, shifts, bounds, place };

  function place(r: number, posedBones: readonly IAutoMovieResolvedBone[]): void {
    const rest: IAutoMovieResolvedBone = restBones[carriers[r]!]!;
    const posed: IAutoMovieResolvedBone = posedBones[carriers[r]!]!;
    const { x: qx, y: qy, z: qz, w: qw }: IAutoMovieQuaternion = multiply(
      posed.worldRotation,
      backs[r] ??= inverse(rest.worldRotation),
    );
    const xx: number = qx * qx;
    const yy: number = qy * qy;
    const zz: number = qz * qz;
    const xy: number = qx * qy;
    const xz: number = qx * qz;
    const yz: number = qy * qz;
    const wx: number = qw * qx;
    const wy: number = qw * qy;
    const wz: number = qw * qz;
    const m0: number = 1 - 2 * (yy + zz);
    const m1: number = 2 * (xy - wz);
    const m2: number = 2 * (xz + wy);
    const m3: number = 2 * (xy + wz);
    const m4: number = 1 - 2 * (xx + zz);
    const m5: number = 2 * (yz - wx);
    const m6: number = 2 * (xz - wy);
    const m7: number = 2 * (yz + wx);
    const m8: number = 1 - 2 * (xx + yy);
    const m: number = 9 * r;
    turns[m] = m0;
    turns[m + 1] = m1;
    turns[m + 2] = m2;
    turns[m + 3] = m3;
    turns[m + 4] = m4;
    turns[m + 5] = m5;
    turns[m + 6] = m6;
    turns[m + 7] = m7;
    turns[m + 8] = m8;
    const { x, y, z } = rest.worldPosition;
    shifts[3 * r] = posed.worldPosition.x - (m0 * x + m1 * y + m2 * z);
    shifts[3 * r + 1] = posed.worldPosition.y - (m3 * x + m4 * y + m5 * z);
    shifts[3 * r + 2] = posed.worldPosition.z - (m6 * x + m7 * y + m8 * z);
    const box: ArrayLike<number> = regions[r]!.bounds;
    // Arvo (1990): the bounds of a rotated box directly from its matrix.
    const extent: number =
      Math.max(Math.abs(box[0]!), Math.abs(box[3]!)) +
      Math.max(Math.abs(box[1]!), Math.abs(box[4]!)) +
      Math.max(Math.abs(box[2]!), Math.abs(box[5]!));
    for (let axis: number = 0; axis < 3; ++axis) {
      const shift: number = shifts[3 * r + axis]!;
      let low: number = shift;
      let high: number = shift;
      for (let k: number = 0; k < 3; ++k) {
        const entry: number = turns[m + 3 * axis + k]!;
        const first: number = entry * box[k]!;
        const second: number = entry * box[k + 3]!;
        low += Math.min(first, second);
        high += Math.max(first, second);
      }
      // A reader maps a point back by the transposed matrix. A point that
      // it finds in the box must lie in these bounds. In epsilons of the
      // farthest reach, the products and sums of both ways round by less
      // than 8 each. The product of two unit quaternions misses the unit
      // square by less than 14. Its matrix misses its inverse by four times
      // that, and by less than 12 more for the rounding of its entries.
      const error: number =
        128 * Number.EPSILON * (Math.abs(shift) + extent) +
        8 * Number.MIN_VALUE;
      bounds[6 * r + axis] = low - error;
      bounds[6 * r + 3 + axis] = high + error;
    }
  }
}
