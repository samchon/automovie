import type {
  AutoMovieHumanoidBone,
  IAutoMovieBoneBuffer,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { conjugateQuaternionRow } from "../quaternion-rows/conjugateQuaternionRow";
import { multiplyQuaternionRows } from "../quaternion-rows/multiplyQuaternionRows";
import { normalizeQuaternionRow } from "../quaternion-rows/normalizeQuaternionRow";
import { rotateVectorByQuaternionRow } from "../quaternion-rows/rotateVectorByQuaternionRow";

/** Prepare rest-to-pose motion buffers. */
export function bufferBones(
  rest: readonly IAutoMovieResolvedBone[],
): IAutoMovieBoneBuffer {
  const count: number = rest.length;
  const bones: AutoMovieHumanoidBone[] = rest.map(
    (b: IAutoMovieResolvedBone): AutoMovieHumanoidBone => b.bone,
  );
  const names: Map<AutoMovieHumanoidBone, number> = new Map(
    bones.map(
      (
        b: AutoMovieHumanoidBone,
        i: number,
      ): [AutoMovieHumanoidBone, number] => [b, i],
    ),
  );
  // rest rotations inverted, rest origins, posed origins, rotations from rest to pose
  const inverse: Float64Array = new Float64Array(4 * count);
  const origins: Float64Array = new Float64Array(3 * count);
  const posed: Float64Array = new Float64Array(3 * count);
  const rotations: Float64Array = new Float64Array(4 * count);
  rest.forEach((b: IAutoMovieResolvedBone, i: number): void => {
    inverse.set(
      [
        b.worldRotation.x,
        b.worldRotation.y,
        b.worldRotation.z,
        b.worldRotation.w,
      ],
      4 * i,
    );
    normalizeQuaternionRow(inverse, 4 * i);
    conjugateQuaternionRow(inverse, 4 * i, inverse, 4 * i);
    origins.set(
      [b.worldPosition.x, b.worldPosition.y, b.worldPosition.z],
      3 * i,
    );
  });
  // at rest every motion is the identity, applied as an exact copy
  let resting: boolean = true;
  function reset(): void {
    resting = true;
    for (let i: number = 0; i < count; ++i) {
      rotations[4 * i] = 0;
      rotations[4 * i + 1] = 0;
      rotations[4 * i + 2] = 0;
      rotations[4 * i + 3] = 1;
      for (let a: number = 0; a < 3; ++a)
        posed[3 * i + a] = origins[3 * i + a]!;
    }
  }
  reset();
  function update(list: readonly IAutoMovieResolvedBone[]): void {
    if (list.length !== count)
      throw new Error(`posed bones number ${list.length}, rest bones ${count}`);
    resting = false;
    for (let i: number = 0; i < count; ++i) {
      const b: IAutoMovieResolvedBone = list[i]!;
      if (b.bone !== bones[i])
        throw new Error(`posed bone ${i} is ${b.bone}, rest bone ${bones[i]}`);
      const o: number = 4 * i;
      rotations[o] = b.worldRotation.x;
      rotations[o + 1] = b.worldRotation.y;
      rotations[o + 2] = b.worldRotation.z;
      rotations[o + 3] = b.worldRotation.w;
      multiplyQuaternionRows(rotations, o, inverse, o, rotations, o);
      normalizeQuaternionRow(rotations, o);
      posed[3 * i] = b.worldPosition.x;
      posed[3 * i + 1] = b.worldPosition.y;
      posed[3 * i + 2] = b.worldPosition.z;
    }
  }
  function copy(
    v: ArrayLike<number>,
    vi: number,
    out: Float64Array,
    oi: number,
  ): void {
    out[oi] = v[vi]!;
    out[oi + 1] = v[vi + 1]!;
    out[oi + 2] = v[vi + 2]!;
  }
  function turn(
    bone: number,
    v: ArrayLike<number>,
    vi: number,
    out: Float64Array,
    oi: number,
  ): void {
    return resting
      ? copy(v, vi, out, oi)
      : rotateVectorByQuaternionRow(rotations, 4 * bone, v, vi, out, oi);
  }
  function apply(
    bone: number,
    p: ArrayLike<number>,
    pi: number,
    out: Float64Array,
    oi: number,
  ): void {
    if (resting) return copy(p, pi, out, oi);
    const o: number = 3 * bone;
    out[oi] = p[pi]! - origins[o]!;
    out[oi + 1] = p[pi + 1]! - origins[o + 1]!;
    out[oi + 2] = p[pi + 2]! - origins[o + 2]!;
    rotateVectorByQuaternionRow(rotations, 4 * bone, out, oi, out, oi);
    out[oi] = out[oi]! + posed[o]!;
    out[oi + 1] = out[oi + 1]! + posed[o + 1]!;
    out[oi + 2] = out[oi + 2]! + posed[o + 2]!;
  }
  return {
    bones,
    index: (bone: AutoMovieHumanoidBone): number => {
      const i: number | undefined = names.get(bone);
      if (i === undefined)
        throw new Error(`bone ${bone} is missing from the rest or posed bones`);
      return i;
    },
    update,
    reset,
    apply,
    turn,
    rotations,
  };
}
