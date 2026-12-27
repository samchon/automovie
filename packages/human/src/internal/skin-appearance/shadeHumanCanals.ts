import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations as U,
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
  const apart = (v: number, x: number, y: number, z: number): number =>
    AutoMovieGeometryMath.hypot(
      positions[3 * v]! - x,
      positions[3 * v + 1]! - y,
      positions[3 * v + 2]! - z,
    );
  const radii: Map<number, number> = new Map(Array.from(rims, (
    [canal, rim]: [number, Set<number>],
  ): [number, number] => {
    const mean = (k: number): number =>
      Array.from(rim).reduce((sum: number, v: number): number => sum + positions[3 * v + k]!, 0) / rim.size;
    const [x, y, z]: [number, number, number] = [mean(0), mean(1), mean(2)];
    return [canal, Array.from(rim).reduce((sum: number, v: number): number => sum + apart(v, x, y, z), 0) / rim.size];
  }));
  for (let v: number = 0; v < canals.length; ++v) {
    const rim: Set<number> | undefined = rims.get(canals[v]!);
    if (rim === undefined) continue;
    let depth: number = Infinity;
    for (const w of rim)
      depth =
        Math.min(depth, apart(w, positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!));
    const radius: number = radii.get(canals[v]!)!;
    const access: number = U.smoothstepBetween(
      HIDDEN,
      OPEN,
      radius * radius / (radius * radius + depth * depth),
    );
    for (let c: number = 0; c < 3; ++c)
      colors[3 * v +
      c] = DEEP[c]! + access * (1 -
      DEEP[c]!);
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
