import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";

import type { IHumanCanalLight } from "./IHumanCanalLight";

/**
 * Weigh the light inside the canals of the skin.
 *
 * A point at the depth `h` behind an opening of the radius `r` sees the share
 * `r^2 / (r^2 + h^2)` of what stands before the opening. The light it throws back falls
 * with that share and reddens, since it has met more skin on its way. The wall reflects no
 * lamp, and neither does the rim that turns into it.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the light inside a nostril, over that at its opening
 *
 * @param positions Rest positions of the skin.
 * @param corners Vertices of its triangles.
 * @param canals The canal each vertex lies in, or -1 for outer skin.
 */
export function shadeHumanCanals(
  positions: ArrayLike<number>,
  corners: ArrayLike<number>,
  canals: Int32Array,
): IHumanCanalLight {
  const colors: Float32Array = new Float32Array(3 * canals.length).fill(1);
  const gloss: Float32Array = Float32Array.from(
    canals,
    (canal: number): number => canal < 0 ? 1 : 0,
  );
  const rims: Map<number, Set<number>> = new Map();
  for (let i: number = 0; i < corners.length; i += 3) {
    const triangle: [number, number, number] = [
      corners[i]!,
      corners[i + 1]!,
      corners[i + 2]!,
    ];
    const canal: number = Math.max(
      ...triangle.map((v: number): number => canals[v]!),
    );
    if (canal < 0 || triangle.every((v: number): boolean => canals[v]! >= 0))
      continue;
    const rim: Set<number> = rims.get(canal) ?? new Set();
    rims.set(canal, rim);
    for (const v of triangle)
      if (canals[v]! < 0) gloss[v] = 0;
      else rim.add(v);
  }
  const rimData: Map<number, { readonly offsets: Int32Array; readonly radiusSq: number }> = new Map();
  for (const [canal, rim] of rims) {
    const offsets: Int32Array = new Int32Array(rim.size);
    let [mx, my, mz]: [number, number, number] = [0, 0, 0];
    let idx: number = 0;
    for (const v of rim) {
      const at: number = 3 * v;
      offsets[idx++] = at;
      mx += positions[at]!;
      my += positions[at + 1]!;
      mz += positions[at + 2]!;
    }
    const invSize: number = 1 / rim.size;
    mx *= invSize;
    my *= invSize;
    mz *= invSize;
    let sumR: number = 0;
    for (let k: number = 0; k < offsets.length; ++k) {
      const at: number = offsets[k]!;
      sumR += AutoMovieGeometryMath.hypot(positions[at]! - mx, positions[at + 1]! - my, positions[at + 2]! - mz);
    }
    const radius: number = sumR * invSize;
    rimData.set(canal, { offsets, radiusSq: radius * radius });
  }
  for (let v: number = 0; v < canals.length; ++v) {
    const data = rimData.get(canals[v]!);
    if (data === undefined) continue;
    const vx: number = positions[3 * v]!;
    const vy: number = positions[3 * v + 1]!;
    const vz: number = positions[3 * v + 2]!;
    const { offsets, radiusSq } = data;
    let depthSq: number = Infinity;
    for (let k: number = 0; k < offsets.length; ++k) {
      const at: number = offsets[k]!;
      const dx: number = positions[at]! - vx;
      const dy: number = positions[at + 1]! - vy;
      const dz: number = positions[at + 2]! - vz;
      const dSq: number = dx * dx + dy * dy + dz * dz;
      if (dSq < depthSq) depthSq = dSq;
    }
    const access: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(
      HIDDEN,
      OPEN,
      radiusSq / (radiusSq + depthSq),
    );
    for (let c: number = 0; c < 3; ++c)
      colors[3 * v + c] = DEEP[c]! + access * (1 - DEEP[c]!);
  }
  return { colors, gloss };
}

/** Shares of what stands before the opening at which the least and the whole light arrives. */
const HIDDEN: number = 0.13;
const OPEN: number = 0.91;

/** Light thrown back at the end of a canal over that at its opening, linear red, green and blue. */
const DEEP: readonly [number, number, number] = [
  0.21 / 0.86,
  0.13 / 0.7,
  0.105 / 0.66,
];
