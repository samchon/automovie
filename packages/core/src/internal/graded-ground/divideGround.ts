import type { IAutoMovieHeightRule } from "@automovie/interface";

import { GROUND_LATTICE } from "./GROUND_LATTICE";
import { GROUND_TRIANGLE_LIMIT } from "./GROUND_TRIANGLE_LIMIT";
import type { IGradedGround } from "./IGradedGround";
import { boundGroundTriangle } from "./boundGroundTriangle";

/** A ground divided into right triangles that meet edge to edge. */
export interface IGroundTriangles {
  /** World metres of one lattice cell. */
  readonly cell: number;

  /**
   * Lattice coordinates of each triangle's corners, clockwise as points of `x` and
   * `z`, its long side first: six numbers each.
   */
  readonly corners: readonly number[];
}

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
 * @throws {Error} If that takes more than the greatest number of triangles.
 */
export function divideGround(ground: IGradedGround): IGroundTriangles {
  const { x, z, width, depth }: IAutoMovieHeightRule.IExtent = ground.extent;
  const n: number = GROUND_LATTICE;
  const cell: number = Math.max(width, depth) / n;
  const divided: Set<number> = new Set();

  /** Divides a middle, and before it every middle that it depends on. */
  function divide(i: number, j: number): void {
    const waiting: number[] = [i, j];
    while (waiting.length > 0) {
      const v: number = waiting.pop()!;
      const u: number = waiting.pop()!;
      const key: number = u * (2 * n) + v;
      if (divided.has(key) || ((u === 0 || u === n) && (v === 0 || v === n)))
        continue;
      divided.add(key);
      if (divided.size > GROUND_TRIANGLE_LIMIT)
        throw new Error(
          `takes more than ${GROUND_TRIANGLE_LIMIT} triangles at a tolerance of ${ground.tolerance} m`,
        );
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
  }

  /** Visits the triangles that cover the parcel, dividing where told to. */
  function visit(
    splits: (corners: readonly number[]) => boolean,
    leaf: (corners: readonly number[]) => void,
  ): void {
    const waiting: (readonly number[])[] = [
      [n, n, 0, 0, 0, n],
      [0, 0, n, n, n, 0],
    ];
    while (waiting.length > 0) {
      const corners: readonly number[] = waiting.pop()!;
      const [ax, az, bx, bz, cx, cz] = corners as [
        number,
        number,
        number,
        number,
        number,
        number,
      ];
      if (
        Math.min(ax, bx, cx) * cell >= width ||
        Math.min(az, bz, cz) * cell >= depth
      )
        continue;
      if (!splits(corners)) {
        leaf(corners);
        continue;
      }
      const mx: number = (ax + bx) / 2;
      const mz: number = (az + bz) / 2;
      waiting.push([bx, bz, cx, cz, mx, mz], [cx, cz, ax, az, mx, mz]);
    }
  }

  visit(
    (corners: readonly number[]): boolean => {
      const mx: number = (corners[0]! + corners[2]!) / 2;
      const mz: number = (corners[1]! + corners[3]!) / 2;
      if (divided.has(mx * (2 * n) + mz)) return true;
      if (
        boundGroundTriangle(
          ground,
          corners.map(
            (value: number, k: number): number =>
              (k % 2 === 0 ? x : z) + value * cell,
          ),
        ) <= ground.tolerance
      )
        return false;
      if (!Number.isInteger(mx) || !Number.isInteger(mz))
        throw new Error(
          `takes triangles finer than ${cell} m at a tolerance of ${ground.tolerance} m`,
        );
      divide(mx, mz);
      return true;
    },
    (): void => {},
  );
  const corners: number[] = [];
  visit(
    (triangle: readonly number[]): boolean =>
      divided.has(
        ((triangle[0]! + triangle[2]!) / 2) * (2 * n) +
          (triangle[1]! + triangle[3]!) / 2,
      ),
    (triangle: readonly number[]): void => {
      corners.push(...triangle);
    },
  );
  return { cell, corners };
}
