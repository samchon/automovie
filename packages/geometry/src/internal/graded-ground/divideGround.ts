import type { IAutoMovieHeightRule } from "@automovie/interface";

import type * as AutoMovieGeometryGradedGroundOperations from "../../operations/AutoMovieGeometryGradedGroundOperations";
import { GROUND_DIVISION_LIMIT } from "./GROUND_DIVISION_LIMIT";
import { GROUND_LATTICE } from "./GROUND_LATTICE";
import type { IGroundTriangles } from "./IGroundTriangles";
import { boundGroundTriangle } from "./boundGroundTriangle";
import { groundClipDistance } from "./groundClipDistance";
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
  const clip: number = ground.beds.length > 0 ? groundClipDistance(ground.extent) : 0;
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

  const whole: readonly ITriangle[] = [
    { corners: [n, n, 0, 0, 0, n], among: ground.beds },
    { corners: [0, 0, n, n, n, 0], among: ground.beds },
  ];
  /** Whether a triangle reaches the parcel, which fills a part of the square. */
  function lies({ corners }: ITriangle): boolean {
    const [ax, az, bx, bz, cx, cz] = corners;
    return Math.min(ax!, bx!, cx!) * cell < width &&
      Math.min(az!, bz!, cz!) * cell < depth;
  }
  function halvesOf(triangle: ITriangle): readonly ITriangle[] {
    if (triangle.halves) return triangle.halves;
    const [ax, az, bx, bz, cx, cz] = triangle.corners;
    const mx: number = (ax! + bx!) / 2;
    const mz: number = (az! + bz!) / 2;
    // A half lies in its whole, so no other bed can reach it. A forced
    // division that was never bounded hands on what it was given.
    const among = triangle.reached ?? triangle.among;
    return (triangle.halves = [
      { corners: [bx!, bz!, cx!, cz!, mx, mz], among },
      { corners: [cx!, cz!, ax!, az!, mx, mz], among },
    ]);
  }
  function isDivided({ corners: [ax, az, bx, bz] }: ITriangle): boolean {
    return divided.has(((ax! + bx!) / 2) * (2 * n) + (az! + bz!) / 2);
  }
  // A point is a corner of up to eight triangles of one size and of the greater ones about it.
  const places: Map<number, IAutoMovieHeightRule.IBedCorner> = new Map();
  function placeOf(u: number, v: number): IAutoMovieHeightRule.IBedCorner {
    const key: number = u * (2 * n) + v;
    let place: IAutoMovieHeightRule.IBedCorner | undefined = places.get(key);
    if (place === undefined)
      places.set(key, (place = axes.world(u * cell, v * cell)));
    return place;
  }
  function missOf(triangle: ITriangle): number {
    if (triangle.miss !== undefined) return triangle.miss;
    const { corners } = triangle;
    const a = placeOf(corners[0]!, corners[1]!);
    const b = placeOf(corners[2]!, corners[3]!);
    const c = placeOf(corners[4]!, corners[5]!);
    const reached: AutoMovieGeometryGradedGroundOperations.IGroundBed[] = [];
    triangle.miss = boundGroundTriangle(ground, [
      a.x,
      a.z,
      b.x,
      b.z,
      c.x,
      c.z,
    ], clip, triangle.among, reached);
    triangle.reached = reached;
    return triangle.miss;
  }

  // Whether a triangle was left that misses by too much.
  let short: boolean = false;
  let level: ITriangle[] = whole.filter(lies);
  let room: boolean = true;
  while (room && level.length > 0) {
    const next: ITriangle[] = [];
    for (const triangle of level) {
      if (!isDivided(triangle)) {
        if (missOf(triangle) <= ground.tolerance) continue;
        const { corners } = triangle;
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
      for (const half of halvesOf(triangle)) if (lies(half)) next.push(half);
    }
    level = next;
  }

  const drawn: number[] = [];
  let miss: number = ground.tolerance;
  const waiting: ITriangle[] = [...whole];
  while (waiting.length > 0) {
    const triangle: ITriangle = waiting.pop()!;
    if (!lies(triangle)) continue;
    if (isDivided(triangle)) waiting.push(...halvesOf(triangle));
    else {
      for (const value of triangle.corners) drawn.push(value);
      if (short) miss = Math.max(miss, missOf(triangle));
    }
  }
  return { cell, corners: drawn, miss: miss > ground.tolerance ? miss : null };
}

/** A triangle of the lattice, its long side first, with what is known of it so far. */
interface ITriangle {
  readonly corners: readonly number[];

  /** Beds that can reach it, or any triangle that it is a part of. */
  readonly among: readonly AutoMovieGeometryGradedGroundOperations.IGroundBed[];

  /** Those of `among` that can reach it, once it was bounded. */
  reached?: readonly AutoMovieGeometryGradedGroundOperations.IGroundBed[];

  /** Metres by which it misses the ground at most, once that was asked for. */
  miss?: number;

  /** Its two halves, once it was divided. */
  halves?: readonly ITriangle[];
}

type IGradedGround = AutoMovieGeometryGradedGroundOperations.IGradedGround;
