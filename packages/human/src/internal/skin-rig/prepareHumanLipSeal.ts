import {
  AutoMovieGeometryMath,
  AutoMovieGeometryShortestPathOperations,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";

import { HUMAN_LIP_CLOSURE } from "./HUMAN_LIP_CLOSURE";
import type { IHumanLipSeal } from "./IHumanLipSeal";

/**
 * Prepare the closure of the lips in any pose.
 *
 * Expressions are stored one by one and add up, so two that each close the
 * mouth push the lips through each other. Read the free edges where the pose
 * puts them. At each lateral position the lips then share the way to contact
 * (`HUMAN_LIP_CLOSURE`).
 *
 * The red of a lip moves whole. From its border the motion fades along the skin
 * with the smoothstep `3 t^2 - 2 t^3` and ends at the lip's `reach`, so the skin of
 * the chin gives the way, as over a real jaw. Inside the mouth it fades from the
 * edge to the lining bound to the bone. A place as far from one edge as from the
 * other takes half of each lip's motion, and one twice as far from the other takes
 * its own lip's alone.
 * A place at some distance from its lip's edge follows the mean way of the part
 * of the edge within that distance to either side, so the edge's own small waves
 * do not run down the chin. When sealing the lips whole, both rims meet on one
 * smooth 3D seam curve (degree-2 tricube local regression with bandwidth
 * proportional to the median rim edge length, capped at a small fraction of
 * mouth width and skipped on coarse fixtures) so sagittal overjet and
 * single-vertex mesh sawteeth between mismatched upper/lower stations leave no
 * gap.
 *
 * @param input The skin at rest in metres, its triangles, the lips' edges
 *   (`readHumanMouthRimSides`), the lining by vertex, and the height of each lip's
 *   red and its reach on the skin in metres.
 * @returns The closure, or null for a skin without two edges.
 */
export function prepareHumanLipSeal(input: {
  positions: ArrayLike<number>;
  indices: ArrayLike<number>;
  rimSides: Int8Array;
  /** 0 for skin, 1 for lining that is free and 2 for lining bound to the bone. */
  lining: Uint8Array;
  upper: IHumanLipReach;
  lower: IHumanLipReach;
}): IHumanLipSeal | null {
  const { positions, indices, rimSides, lining }: typeof input = input;
  const upper: number[] = across(1);
  const lower: number[] = across(-1);
  if (upper.length < 2 || lower.length < 2) return null;

  // Each commissure closes both lips though `readHumanMouthRimSides` assigns
  // the shared corner vertex to one side. Close both polylines at their shared
  // endpoints so both edges span the whole mouth from corner to corner.
  const upperLine: number[] = [...upper];
  const lowerLine: number[] = [...lower];
  if (positions[3 * upperLine[0]! + 2]! < positions[3 * lowerLine[0]! + 2]!)
    lowerLine.unshift(upperLine[0]!);
  else if (positions[3 * lowerLine[0]! + 2]! < positions[3 * upperLine[0]! + 2]!)
    upperLine.unshift(lowerLine[0]!);
  if (positions[3 * upperLine[upperLine.length - 1]! + 2]! > positions[3 * lowerLine[lowerLine.length - 1]! + 2]!)
    lowerLine.push(upperLine[upperLine.length - 1]!);
  else if (positions[3 * lowerLine[lowerLine.length - 1]! + 2]! > positions[3 * upperLine[upperLine.length - 1]! + 2]!)
    upperLine.push(lowerLine[lowerLine.length - 1]!);

  // Distances run over the edges near the mouth.
  const farthest: number = Math.max(input.upper.reach, input.lower.reach);
  const links: Map<number, number[]> = new Map();
  const [low, high]: [number[], number[]] = [[0, 1, 2], [0, 1, 2]].map(
    (axes: number[], end: number): number[] =>
      axes.map((axis: number): number => {
        const row: number[] = [...upper, ...lower].map(
          (v: number): number => positions[3 * v + axis]!,
        );
        return end === 0
          ? Math.min(...row) - 2 * farthest
          : Math.max(...row) + 2 * farthest;
      }),
  ) as [number[], number[]];
  function near(v: number): boolean {
    return low.every((value: number, axis: number): boolean =>
      positions[3 * v + axis]! >= value && positions[3 * v + axis]! <= high[axis]!);
  }
  for (let t: number = 0; t < indices.length; t += 3) {
    if (!near(indices[t]!) && !near(indices[t + 1]!) && !near(indices[t + 2]!))
      continue;
    for (let k: number = 0; k < 3; ++k) {
      const a: number = indices[t + k]!;
      const b: number = indices[t + (k + 1) % 3]!;
      push(links, a, b);
      push(links, b, a);
    }
  }
  function measure(sources: Iterable<number>, limit: number): Float64Array {
    return AutoMovieGeometryShortestPathOperations.searchShortestPaths({
      count: positions.length / 3,
      limit,
      sources: Array.from(sources, (
        v: number,
      ): { node: number; distance: number } => ({
        node: v, distance: 0,
      })),
      edges: (
        from: number,
        offer: (other: number, length: number) => void,
      ): void => {
        for (const other of links.get(from) ?? [])
          offer(other, AutoMovieGeometryMath.hypot(
            positions[3 * other]! - positions[3 * from]!,
            positions[3 * other + 1]! - positions[3 * from + 1]!,
            positions[3 * other + 2]! - positions[3 * from + 2]!,
          ));
      },
    });
  }
  // A share reads the other edge up to twice the way to its own.
  const above: Float64Array = measure(upper, 2 * farthest);
  const below: Float64Array = measure(lower, 2 * farthest);
  const wall: Float64Array = measure(
    [...links.keys()].filter((v: number): boolean => lining[v] === 2),
    farthest,
  );

  /** Share of a lip's motion at a distance from its edge. */
  function fade(
    own: number,
    other: number,
    fixed: number | undefined,
    { red, reach }: IHumanLipReach,
  ): number {
    if (!(own < reach)) return 0;
    const t: number = fixed === undefined
      ? Math.min(1, (reach - own) / (reach - red))
      : Math.min(
          1 - own / reach,
          fixed === Infinity ? 1 : fixed / (own + fixed),
        );
    const lip: number = own === 0
      ? other === 0
        ? 0.5
        : 1
      : Math.min(1, other / (2 * own));
    return AutoMovieGeometryUnitStepOperations.smoothstep(t) * lip;
  }
  const shares: [vertex: number, upperFade: number, lowerFade: number, away: number][] = [];
  for (const v of links.keys()) {
    const fixed: number | undefined = lining[v] === 0 ? undefined : wall[v]!;
    const uFade: number = fade(above[v]!, below[v]!, fixed, input.upper);
    const lFade: number = fade(below[v]!, above[v]!, fixed, input.lower);
    if (uFade !== 0 || lFade !== 0)
      shares.push([v, uFade, lFade, Math.min(above[v]!, below[v]!)]);
  }
  shares.sort(([a], [b]): number => a - b);
  const vertices: number[] = shares.map(([v]): number => v);

  const pair: number[] = [0, 0, 0, 0];
  function write(
    posed: ArrayLike<number>,
    out: Float64Array,
    whole: boolean,
  ): void {
    const [from, to]: [number, number] = range(posed);
    // Between two vertices of the edges the way runs straight. Deduplicate
    // coincident lateral stations so linear slopes never divide by zero.
    const rawStations: number[] = [from, ...[...upper, ...lower]
      .map((v: number): number => posed[3 * v + 2]!)
      .filter((z: number): boolean => z > from && z < to)
      .sort((a: number, b: number): number => a - b), to];
    const stations: number[] = [];
    for (const z of rawStations) {
      const prev: number | undefined = stations[stations.length - 1];
      if (prev === undefined || z - prev > 1e-9) stations.push(z);
    }
    if (stations.length < 2) {
      out.fill(0);
      return;
    }
    const stationCount: number = stations.length;
    const ux: number[] = new Array<number>(stationCount).fill(0);
    const uy: number[] = new Array<number>(stationCount).fill(0);
    const lx: number[] = new Array<number>(stationCount).fill(0);
    const ly: number[] = new Array<number>(stationCount).fill(0);
    const valid: Uint8Array = new Uint8Array(stationCount);
    for (let k: number = 0; k < stationCount; ++k) {
      if (!readPair(posed, stations[k]!, pair)) continue;
      valid[k] = 1;
      ux[k] = pair[0]!;
      uy[k] = pair[1]!;
      lx[k] = pair[2]!;
      ly[k] = pair[3]!;
    }

    const uWayX: number[] = new Array<number>(stationCount).fill(0);
    const uWayY: number[] = new Array<number>(stationCount).fill(0);
    const lWayX: number[] = new Array<number>(stationCount).fill(0);
    const lWayY: number[] = new Array<number>(stationCount).fill(0);
    const uWeight: number = HUMAN_LIP_CLOSURE.upper;
    const lWeight: number = 1 - uWeight;
    if (whole) {
      const seamX: number[] = new Array<number>(stationCount).fill(0);
      const seamY: number[] = new Array<number>(stationCount).fill(0);
      for (let k: number = 0; k < stationCount; ++k) {
        if (valid[k] === 0) continue;
        seamX[k] = lWeight * ux[k]! + uWeight * lx[k]!;
        seamY[k] = lWeight * uy[k]! + uWeight * ly[k]!;
      }
      const rimEdge: number = Math.max(
        medianRimEdgeLength(posed, upperLine),
        medianRimEdgeLength(posed, lowerLine),
      );
      const mouthWidth: number = to - from;
      const bandwidth: number = Math.min(
        SEAM_SMOOTH_EDGES * rimEdge,
        SEAM_SMOOTH_SPAN * mouthWidth,
      );
      const smoothX: number[] =
        rimEdge > 0 && bandwidth >= SEAM_SMOOTH_MIN_EDGES * rimEdge
          ? smoothSeam(stations, seamX, valid, bandwidth)
          : seamX;
      const smoothY: number[] =
        rimEdge > 0 && bandwidth >= SEAM_SMOOTH_MIN_EDGES * rimEdge
          ? smoothSeam(stations, seamY, valid, bandwidth)
          : seamY;
      for (let k: number = 0; k < stationCount; ++k) {
        if (valid[k] === 0) continue;
        uWayX[k] = smoothX[k]! - ux[k]!;
        uWayY[k] = smoothY[k]! - uy[k]!;
        lWayX[k] = smoothX[k]! - lx[k]!;
        lWayY[k] = smoothY[k]! - ly[k]!;
      }
    } else {
      for (let k: number = 0; k < stationCount; ++k) {
        if (valid[k] === 0) continue;
        const dy: number = uy[k]! - ly[k]!;
        if (!(dy < 0)) continue;
        uWayY[k] = uWeight * (-dy);
        lWayY[k] = -lWeight * (-dy);
      }
    }

    const uSumX: number[] = accumulate(stations, uWayX);
    const uSumY: number[] = accumulate(stations, uWayY);
    const lSumX: number[] = accumulate(stations, lWayX);
    const lSumY: number[] = accumulate(stations, lWayY);
    shares.forEach((
      [v, uFade, lFade, away]: [number, number, number, number],
      i: number,
    ): void => {
      const z: number = Math.max(from, Math.min(to, posed[3 * v + 2]!));
      if (away === 0) {
        const sx: number =
          uFade * sampleLine(stations, uWayX, z) +
          lFade * sampleLine(stations, lWayX, z);
        const sy: number =
          uFade * sampleLine(stations, uWayY, z) +
          lFade * sampleLine(stations, lWayY, z);
        out[3 * i] = sx;
        out[3 * i + 1] = sy;
      } else {
        const inv: number = 1 / (2 * away);
        const uAvgX: number =
          (integrate(stations, uWayX, uSumX, z + away) -
            integrate(stations, uWayX, uSumX, z - away)) * inv;
        const lAvgX: number =
          (integrate(stations, lWayX, lSumX, z + away) -
            integrate(stations, lWayX, lSumX, z - away)) * inv;
        const uAvgY: number =
          (integrate(stations, uWayY, uSumY, z + away) -
            integrate(stations, uWayY, uSumY, z - away)) * inv;
        const lAvgY: number =
          (integrate(stations, lWayY, lSumY, z + away) -
            integrate(stations, lWayY, lSumY, z - away)) * inv;
        out[3 * i] = uFade * uAvgX + lFade * lAvgX;
        out[3 * i + 1] = uFade * uAvgY + lFade * lAvgY;
      }
      out[3 * i + 2] = 0;
    });
  }

  /** The lateral range that both edges span in a pose. */
  function range(posed: ArrayLike<number>): [number, number] {
    const ends = (list: readonly number[]): [number, number] => {
      let min: number = Infinity;
      let max: number = -Infinity;
      for (const v of list) {
        min = Math.min(min, posed[3 * v + 2]!);
        max = Math.max(max, posed[3 * v + 2]!);
      }
      return [min, max];
    };
    const [a, b]: [number, number] = ends(upperLine);
    const [c, d]: [number, number] = ends(lowerLine);
    return [Math.max(a, c), Math.min(b, d)];
  }

  /**
   * Both edges' places `[upperX, upperY, lowerX, lowerY]` at a lateral position.
   * An edge that folds back passes a position more than once, and its nearest
   * parts count.
   */
  function readPair(posed: ArrayLike<number>, z: number, out: number[]): boolean {
    let best: number = Infinity;
    pass(posed, upperLine, z, (x: number, y: number): void => {
      pass(posed, lowerLine, z, (otherX: number, otherY: number): void => {
        if (Math.abs(y - otherY) >= best) return;
        best = Math.abs(y - otherY);
        out[0] = x;
        out[1] = y;
        out[2] = otherX;
        out[3] = otherY;
      });
    });
    return best < Infinity;
  }

  /** The two free edges from the person's left to their right. */
  function across(side: number): number[] {
    const list: number[] = [];
    for (let v: number = 0; v < rimSides.length; ++v)
      if (rimSides[v] === side) list.push(v);
    return list.sort(
      (a: number, b: number): number => positions[3 * a + 2]! - positions[3 * b + 2]!,
    );
  }
  return {
    vertices,
    edges: [...upper, ...lower],
    crossing: (posed: ArrayLike<number>): number => {
      const [from, to]: [number, number] = range(posed);
      let worst: number = 0;
      for (const v of upper) {
        const z: number = posed[3 * v + 2]!;
        if (z >= from && z <= to && readPair(posed, z, pair))
          worst = Math.max(worst, pair[3]! - pair[1]!);
      }
      return worst;
    },
    separation: (posed: ArrayLike<number>): number => {
      const [from, to]: [number, number] = range(posed);
      let worst: number = 0;
      for (const list of [upper, lower] as const) {
        for (const v of list) {
          const z: number = posed[3 * v + 2]!;
          if (z >= from && z <= to && readPair(posed, z, pair)) {
            const d: number = AutoMovieGeometryMath.hypot(
              pair[0]! - pair[2]!,
              pair[1]! - pair[3]!,
            );
            if (d > worst) worst = d;
          }
        }
      }
      return worst;
    },
    part: (posed: ArrayLike<number>, out: Float64Array): void =>
      write(posed, out, false),
    close: (posed: ArrayLike<number>, out: Float64Array): void =>
      write(posed, out, true),
  };
}

/**
 * Coarser-rim edge multiple for the quadratic local-regression half-width on
 * dense seams. Six rim edges put 2-edge rim sawteeth deep in the degree-2
 * tricube stopband while reproducing macro lip-arch curvature exactly.
 */
const SEAM_SMOOTH_EDGES: number = 6;

/** Maximum share of mouth width that the seam smoothing half-width may span. */
const SEAM_SMOOTH_SPAN: number = 0.05;

/** Minimum rim edges per half-window needed before local regression runs. */
const SEAM_SMOOTH_MIN_EDGES: number = 2;

/** Minimum valid stations inside a local-regression window to fit a quadratic. */
const SEAM_SMOOTH_MIN_SAMPLES: number = 4;

/** Median 3D segment length along a mouth rim polyline. */
function medianRimEdgeLength(
  posed: ArrayLike<number>,
  line: readonly number[],
): number {
  const lengths: number[] = [];
  for (let k: number = 1; k < line.length; ++k) {
    const a: number = 3 * line[k - 1]!;
    const b: number = 3 * line[k]!;
    const d: number = AutoMovieGeometryMath.hypot(
      posed[b]! - posed[a]!,
      posed[b + 1]! - posed[a + 1]!,
      posed[b + 2]! - posed[a + 2]!,
    );
    if (d > 0) lengths.push(d);
  }
  if (lengths.length === 0) return 0;
  lengths.sort((a: number, b: number): number => a - b);
  const mid: number = lengths.length >> 1;
  return (lengths.length & 1) === 1
    ? lengths[mid]!
    : 0.5 * (lengths[mid - 1]! + lengths[mid]!);
}

/**
 * Smooth a 1D curve sampled on ascending `stations` by degree-2 tricube-weighted
 * local regression (Cleveland 1979 LOESS) with half-width `bandwidth`. Fitting
 * all stations including the commissure ends keeps the corner chord smooth and
 * eliminates corner kinks where the upper and lower rims end at slightly
 * different lateral coordinates.
 */
function smoothSeam(
  stations: readonly number[],
  values: readonly number[],
  valid: Uint8Array,
  bandwidth: number,
): number[] {
  const n: number = stations.length;
  const out: number[] = values.slice();
  if (n < 5 || !(bandwidth > 0)) return out;
  for (let k: number = 0; k < n; ++k) {
    if (valid[k] === 0) continue;
    const z0: number = stations[k]!;
    let s0: number = 0;
    let s1: number = 0;
    let s2: number = 0;
    let s3: number = 0;
    let s4: number = 0;
    let b0: number = 0;
    let b1: number = 0;
    let b2: number = 0;
    let count: number = 0;
    let lo: number = k;
    while (lo > 0 && z0 - stations[lo - 1]! < bandwidth) --lo;
    let hi: number = k;
    while (hi + 1 < n && stations[hi + 1]! - z0 < bandwidth) ++hi;
    for (let j: number = lo; j <= hi; ++j) {
      if (valid[j] === 0) continue;
      const dz: number = stations[j]! - z0;
      const u: number = Math.abs(dz) / bandwidth;
      if (!(u < 1)) continue;
      const u3: number = u * u * u;
      const oneMinus: number = 1 - u3;
      const w: number = oneMinus * oneMinus * oneMinus;
      const x: number = dz / bandwidth;
      const x2: number = x * x;
      const y: number = values[j]!;
      s0 += w;
      s1 += w * x;
      s2 += w * x2;
      s3 += w * x2 * x;
      s4 += w * x2 * x2;
      b0 += w * y;
      b1 += w * x * y;
      b2 += w * x2 * y;
      ++count;
    }
    if (count < SEAM_SMOOTH_MIN_SAMPLES) continue;
    // Solve symmetric 3x3 normal system for constant term a = p(0) via Cramer's rule.
    const c00: number = s2 * s4 - s3 * s3;
    const c01: number = s3 * s2 - s1 * s4;
    const c02: number = s1 * s3 - s2 * s2;
    const det: number = s0 * c00 + s1 * c01 + s2 * c02;
    if (Math.abs(det) <= 1e-18 * s0 * s2 * s4) continue;
    out[k] = (b0 * c00 + b1 * c01 + b2 * c02) / det;
  }
  return out;
}

/** Linearly interpolate a broken line at lateral coordinate `z`. */
function sampleLine(
  stations: readonly number[],
  values: readonly number[],
  z: number,
): number {
  const last: number = stations.length - 1;
  if (z <= stations[0]!) return values[0]!;
  if (z >= stations[last]!) return values[last]!;
  let low: number = 0;
  let high: number = last;
  while (high - low > 1) {
    const middle: number = (low + high) >> 1;
    if (stations[middle]! <= z) low = middle;
    else high = middle;
  }
  const span: number = stations[high]! - stations[low]!;
  if (span <= 0) return values[low]!;
  const t: number = (z - stations[low]!) / span;
  return values[low]! + t * (values[high]! - values[low]!);
}

/** How far a lip's motion runs on the skin, metres from its edge. */
interface IHumanLipReach {
  /** Height of the red, which moves whole. */
  red: number;

  /** Where the motion ends. */
  reach: number;
}

function push(map: Map<number, number[]>, key: number, value: number): void {
  const list: number[] | undefined = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}

/** The integral of a broken line from its first station to each of them. */
function accumulate(
  stations: readonly number[],
  values: readonly number[],
): number[] {
  let sum: number = 0;
  return stations.map((z: number, k: number): number =>
    k === 0
      ? 0
      : (sum += (z - stations[k - 1]!) * (values[k]! + values[k - 1]!) / 2),
  );
}

/** That integral up to any place, the line's ends held beyond its stations. */
function integrate(
  stations: readonly number[],
  values: readonly number[],
  sums: readonly number[],
  z: number,
): number {
  const last: number = stations.length - 1;
  if (z <= stations[0]!) return (z - stations[0]!) * values[0]!;
  if (z >= stations[last]!)
    return sums[last]! +
    (z -
    stations[last]!) * values[last]!;
  let low: number = 0;
  let high: number = last;
  while (high - low > 1) {
    const middle: number = (low + high) >> 1;
    if (stations[middle]! <= z) low = middle;
    else high = middle;
  }
  const along: number = z - stations[low]!;
  const span: number = stations[high]! - stations[low]!;
  const slope: number = span > 0 ? (values[high]! - values[low]!) / span : 0;
  return sums[low]! + along * (values[low]! + slope * along / 2);
}

/** Visit each place where an edge passes a lateral position. */
function pass(
  posed: ArrayLike<number>,
  edge: readonly number[],
  z: number,
  visit: (x: number, y: number) => void,
): void {
  for (let k: number = 1; k < edge.length; ++k) {
    const a: number = 3 * edge[k - 1]!;
    const b: number = 3 * edge[k]!;
    const denom: number = posed[b + 2]! - posed[a + 2]!;
    if (denom === 0) continue;
    const share: number = (z - posed[a + 2]!) / denom;
    if (!(share >= 0 && share <= 1)) continue;
    visit(
      posed[a]! + share * (posed[b]! - posed[a]!),
      posed[a + 1]! + share * (posed[b + 1]! - posed[a + 1]!),
    );
  }
}
