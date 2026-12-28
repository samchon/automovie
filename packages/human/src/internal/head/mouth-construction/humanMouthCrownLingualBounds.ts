import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import type { IHumanTongueSupportQuery } from "./IHumanTongueSupportQuery";
import type { IHumanToothCrownSections } from "./IHumanToothCrownSections";
import { humanToothCrownSections } from "./humanToothCrownSections";
import { reflectHumanTooth } from "./reflectHumanTooth";

/**
 * Lingual bound of each tongue section against the crowns beside it. The tongue has
 * one form for both sides, so the nearer crown of a pair bounds it.
 *
 * The surface between two sketches of a crown is taken as flat triangles
 * between their readings. The plane of the tongue section cuts each triangle in
 * a segment, and the part of it between the section's underside and dorsum
 * bounds the section's half width.
 *
 * @param teeth Placed crowns of both jaws.
 * @param queries Tongue sections along the length, mm.
 * @returns Per query the least lateral place of a crown beside the section, mm,
 *   or `Infinity` if no crown stands there.
 */
export function humanMouthCrownLingualBounds(
  teeth: readonly IAutoMovieHumanToothPlacement[],
  queries: readonly IHumanTongueSupportQuery[],
): number[] {
  const queryCount: number = queries.length;
  const bounds: number[] = new Array<number>(queryCount).fill(Infinity);
  if (queryCount === 0) return bounds;

  // Read query scalars once into dense typed arrays so per-triangle slicing
  // never re-reads query objects or allocates temporary arrays.
  const qx: Float64Array = new Float64Array(queryCount);
  const qFrom: Float64Array = new Float64Array(queryCount);
  const qTo: Float64Array = new Float64Array(queryCount);
  for (let i: number = 0; i < queryCount; ++i) {
    const q: IHumanTongueSupportQuery = queries[i]!;
    qx[i] = q.x;
    qFrom[i] = q.from;
    qTo[i] = q.to;
  }

  const cutTriangle = (
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number,
    active: readonly number[],
  ): void => {
    const triMinX: number = Math.min(ax, bx, cx);
    const triMaxX: number = Math.max(ax, bx, cx);
    for (let ai: number = 0; ai < active.length; ++ai) {
      const i: number = active[ai]!;
      const x: number = qx[i]!;
      if (x <= triMinX || x > triMaxX) continue;
      // Compute the two edge intersections with the plane X = x inline (zero allocations).
      let count: number = 0;
      let y0: number = 0;
      let z0: number = 0;
      let y1: number = 0;
      let z1: number = 0;
      const aLess: boolean = ax < x;
      const bLess: boolean = bx < x;
      const cLess: boolean = cx < x;
      if (aLess !== bLess) {
        const t: number = (x - ax) / (bx - ax);
        y0 = ay + t * (by - ay);
        z0 = az + t * (bz - az);
        ++count;
      }
      if (bLess !== cLess) {
        const t: number = (x - bx) / (cx - bx);
        const y: number = by + t * (cy - by);
        const z: number = bz + t * (cz - bz);
        if (count === 0) {
          y0 = y;
          z0 = z;
        } else {
          y1 = y;
          z1 = z;
        }
        ++count;
      }
      if (cLess !== aLess) {
        const t: number = (x - cx) / (ax - cx);
        const y: number = cy + t * (ay - cy);
        const z: number = cz + t * (az - cz);
        if (count === 0) {
          y0 = y;
          z0 = z;
        } else {
          y1 = y;
          z1 = z;
        }
        ++count;
      }
      if (count !== 2) continue;
      if (y0 > y1) {
        const ty: number = y0;
        const tz: number = z0;
        y0 = y1;
        z0 = z1;
        y1 = ty;
        z1 = tz;
      }
      const from: number = qFrom[i]!;
      const to: number = qTo[i]!;
      if (y1 < from || y0 > to) continue;
      const rise: number = y1 - y0;
      let best: number = bounds[i]!;
      if (rise > 0) {
        const lo: number = y0 > from ? y0 : from;
        const hi: number = y1 < to ? y1 : to;
        const zlo: number = z0 + ((lo - y0) / rise) * (z1 - z0);
        const zhi: number = z0 + ((hi - y0) / rise) * (z1 - z0);
        if (zlo < best) best = zlo;
        if (zhi < best) best = zhi;
      } else {
        if (z0 < best) best = z0;
        if (z1 < best) best = z1;
      }
      bounds[i] = best;
    }
  };

  // Deduplicate identical reflected left/right crowns: on symmetric dentitions
  // reflecting a left tooth produces the exact same right-side geometry as its
  // right counterpart, halving crown-section construction and triangle slicing.
  const seenCrowns: Set<string> = new Set();
  for (const tooth of teeth) {
    if (tooth.crown.missing) continue;
    const reflected: IAutoMovieHumanToothPlacement =
      tooth.side === "left" ? reflectHumanTooth(tooth) : tooth;
    const { kind, width, depth, height, neck: neckWidth, wear } = reflected.crown;
    const [nx, ny, nz] = reflected.neck;
    const [ax, ay, az] = reflected.axis;
    const [ox, oy, oz] = reflected.out;
    const key: string =
      `${kind}|${width}|${depth}|${height}|${neckWidth}|${wear ?? 0}|` +
      `${nx}|${ny}|${nz}|${ax}|${ay}|${az}|${ox}|${oy}|${oz}`;
    if (seenCrowns.has(key)) continue;
    seenCrowns.add(key);

    const crown: IHumanToothCrownSections = humanToothCrownSections(reflected);
    const rings: AutoMovieVector3Tuple[][] = crown.rows.map(
      ({ above, outline }) =>
        outline.map((reading): AutoMovieVector3Tuple =>
          crown.at(above, reading),
        ),
    );
    const tip: AutoMovieVector3Tuple = crown.tip;
    // Compute crown X-bounds to cull non-overlapping tongue queries before triangle slicing.
    let crownMinX: number = tip[0];
    let crownMaxX: number = tip[0];
    for (let r: number = 0; r < rings.length; ++r) {
      const ring: AutoMovieVector3Tuple[] = rings[r]!;
      for (let k: number = 0; k < ring.length; ++k) {
        const px: number = ring[k]![0];
        if (px < crownMinX) crownMinX = px;
        if (px > crownMaxX) crownMaxX = px;
      }
    }
    const crownActive: number[] = [];
    for (let i: number = 0; i < queryCount; ++i) {
      const x: number = qx[i]!;
      if (x > crownMinX && x <= crownMaxX) crownActive.push(i);
    }
    if (crownActive.length === 0) continue;

    rings.push(rings[0]!.map((): AutoMovieVector3Tuple => tip));
    for (let r: number = 1; r < rings.length; ++r) {
      const below: AutoMovieVector3Tuple[] = rings[r - 1]!;
      const above: AutoMovieVector3Tuple[] = rings[r]!;
      // Cull queries per ring band in both X and Y.
      let bandMinX: number = Infinity;
      let bandMaxX: number = -Infinity;
      let bandMinY: number = Infinity;
      let bandMaxY: number = -Infinity;
      for (let k: number = 0; k < below.length; ++k) {
        const p: AutoMovieVector3Tuple = below[k]!;
        const q: AutoMovieVector3Tuple = above[k]!;
        if (p[0] < bandMinX) bandMinX = p[0];
        if (p[0] > bandMaxX) bandMaxX = p[0];
        if (q[0] < bandMinX) bandMinX = q[0];
        if (q[0] > bandMaxX) bandMaxX = q[0];
        if (p[1] < bandMinY) bandMinY = p[1];
        if (p[1] > bandMaxY) bandMaxY = p[1];
        if (q[1] < bandMinY) bandMinY = q[1];
        if (q[1] > bandMaxY) bandMaxY = q[1];
      }
      const bandActive: number[] = [];
      for (let ai: number = 0; ai < crownActive.length; ++ai) {
        const i: number = crownActive[ai]!;
        const x: number = qx[i]!;
        if (x <= bandMinX || x > bandMaxX) continue;
        if (bandMaxY < qFrom[i]! || bandMinY > qTo[i]!) continue;
        bandActive.push(i);
      }
      if (bandActive.length === 0) continue;

      const len: number = below.length;
      for (let k: number = 0; k < len; ++k) {
        const next: number = k + 1 === len ? 0 : k + 1;
        const p0: AutoMovieVector3Tuple = below[k]!;
        const p1: AutoMovieVector3Tuple = below[next]!;
        const p2: AutoMovieVector3Tuple = above[next]!;
        const p3: AutoMovieVector3Tuple = above[k]!;
        cutTriangle(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], bandActive);
        cutTriangle(p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2], bandActive);
      }
    }
  }
  return bounds;
}
