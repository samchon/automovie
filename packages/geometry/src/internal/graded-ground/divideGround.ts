import type { IAutoMovieHeightRule } from "@automovie/interface";

import type * as AutoMovieGeometryGradedGroundOperations from "../../operations/AutoMovieGeometryGradedGroundOperations";
import { GROUND_DIVISION_LIMIT } from "./GROUND_DIVISION_LIMIT";
import { GROUND_LATTICE } from "./GROUND_LATTICE";
import type { IGroundTriangles } from "./IGroundTriangles";
import { boundGroundTriangle } from "./boundGroundTriangle";
import { prepareGroundAxes } from "./prepareGroundAxes";

/**
 * Divide a ground until every triangle misses it by at most its tolerance.
 *
 * This is the right-triangulated irregular network of Evans, Kirkpatrick and
 * Townsend 2001, as Martini (`index.js`, mapbox/martini, ISC) builds it: a
 * triangle that misses the surface by too much is divided at the middle of its
 * long side, and the division of a middle forces that of the two corners opposite
 * it, so neighbours always share whole edges. Martini measures the error on a
 * raster; here the rule's own bound decides, so no detail between samples is
 * missed.
 *
 * The great triangles are divided first. Where a tolerance takes more triangles than
 * there is room for, or finer ones than the lattice holds, the ground stays as fine
 * as it got everywhere and says by how much it may miss.
 *
 * @reference [Martini](https://github.com/mapbox/martini): the triangulated irregular
 * network and its forced divisions
 * @param most The most divided middles that the caller has room for.
 */
export function divideGround(
  ground: IGradedGround,
  most: number = GROUND_DIVISION_LIMIT,
): IGroundTriangles {
  const { along, width, depth }: IAutoMovieHeightRule.IExtent = ground.extent;
  const axes = prepareGroundAxes(ground.extent, along);
  const n: number = GROUND_LATTICE;
  const cell: number = Math.max(width, depth) / n;
  const divided: Set<number> = new Set();

  /**
   * Divides a middle with every middle that it depends on, or none of them where
   * they are more than there is room for.
   */
  function divide(i: number, j: number): boolean {
    const waiting: number[] = [i, j];
    const chain: Set<number> = new Set();
    while (waiting.length > 0) {
      const v: number = waiting.pop()!;
      const u: number = waiting.pop()!;
      const key: number = u * (2 * n) + v;
      if (
        divided.has(key) ||
        chain.has(key) ||
        ((u === 0 ||
        u === n) &&
        (v === 0 ||
        v === n))
      )
        continue;
      if (divided.size + chain.size >= most) return false;
      chain.add(key);
      // The lowest set bit is half the long side's extent along an axis.
      const s: number = (u | v) & -(u | v);
      const opposite: readonly number[] =
        (u & s) !== 0 && (v & s) !== 0
          ? ((u + v) / (2 * s)) % 2 === 0
            ? [u - s, v - s, u + s, v + s]
            : [u - s, v + s, u + s, v - s]
          : (u & s) !== 0
            ? [u, v - s, u, v + s]
            : [u - s, v, u + s, v];
      for (let k: number = 0; k < 4; k += 2)
        if (
          opposite[k]! >= 0 &&
          opposite[k]! <= n &&
          opposite[k + 1]! >= 0 &&
          opposite[k + 1]! <= n
        )
          waiting.push(opposite[k]!, opposite[k + 1]!);
    }
    for (const key of chain) divided.add(key);
    return true;
  }

  const whole: readonly (readonly number[])[] = [
    [n, n, 0, 0, 0, n],
    [0, 0, n, n, n, 0],
  ];
  /** Whether a triangle reaches the parcel, which fills a part of the square. */
  function lies([ax, az, bx, bz, cx, cz]: readonly number[]): boolean {
    return Math.min(ax!, bx!, cx!) * cell < width &&
      Math.min(az!, bz!, cz!) * cell < depth;
  }
  function halves(
    [ax, az, bx, bz, cx, cz]: readonly number[],
  ): readonly [readonly number[], readonly number[]] {
    const mx: number = (ax! + bx!) / 2;
    const mz: number = (az! + bz!) / 2;
    return [
      [bx!, bz!, cx!, cz!, mx, mz],
      [cx!, cz!, ax!, az!, mx, mz],
    ];
  }
  function isDivided([ax, az, bx, bz]: readonly number[]): boolean {
    return divided.has(((ax! + bx!) / 2) * (2 * n) + (az! + bz!) / 2);
  }
  function missOf(corners: readonly number[]): number {
    return boundGroundTriangle(
      ground,
      [0, 2, 4].flatMap((k: number): number[] => {
        const { x, z } = axes.world(corners[k]! * cell, corners[k + 1]! * cell);
        return [x, z];
      }),
    );
  }

  // Whether a triangle was left that misses by too much.
  let short: boolean = false;
  let level: (readonly number[])[] = whole.filter(lies);
  let room: boolean = true;
  while (room && level.length > 0) {
    const next: (readonly number[])[] = [];
    for (const corners of level) {
      if (!isDivided(corners)) {
        if (missOf(corners) <= ground.tolerance) continue;
        const mx: number = (corners[0]! + corners[2]!) / 2;
        const mz: number = (corners[1]! + corners[3]!) / 2;
        const fits: boolean = Number.isInteger(mx) && Number.isInteger(mz);
        if (!fits || !divide(mx, mz)) {
          short = true;
          if (fits) {
            room = false;
            break;
          }
          continue;
        }
      }
      for (const half of halves(corners)) if (lies(half)) next.push(half);
    }
    level = next;
  }

  const drawn: number[] = [];
  let miss: number = ground.tolerance;
  const waiting: (readonly number[])[] = [...whole];
  while (waiting.length > 0) {
    const corners: readonly number[] = waiting.pop()!;
    if (!lies(corners)) continue;
    if (isDivided(corners)) waiting.push(...halves(corners));
    else {
      for (const value of corners) drawn.push(value);
      if (short) miss = Math.max(miss, missOf(corners));
    }
  }
  return { cell, corners: drawn, miss: miss > ground.tolerance ? miss : null };
}

type IGradedGround = AutoMovieGeometryGradedGroundOperations.IGradedGround;
