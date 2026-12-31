import {
  AutoMovieGeometryMath,
  AutoMovieGeometryShortestPathOperations,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";

import type { IHumanRim } from "../skin-net/IHumanRim";
import { HUMAN_LIP_CLOSURE } from "./HUMAN_LIP_CLOSURE";
import type { IHumanLipSeal } from "./IHumanLipSeal";
import { prepareHumanLipSegments } from "./prepareHumanLipSegments";
import { sampleHumanLipWays } from "./sampleHumanLipWays";

/**
 * Prepare the closure of the lips in any pose.
 *
 * Expressions are stored one by one and add up, so two that each close the
 * mouth push the lips through each other. Read the free edges where the pose
 * puts them to part a crossing. To close, pair points by lateral position
 * at rest so each pair shares the way to contact in every pose (`HUMAN_LIP_CLOSURE`).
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
 * single-vertex mesh sawteeth are smoothed over the same span for all shapes.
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
  materialRim?: IHumanRim;
  /** 0 for skin, 1 for lining that is free and 2 for lining bound to the bone. */
  lining: Uint8Array;
  upper: IHumanLipReach;
  lower: IHumanLipReach;
}): IHumanLipSeal | null {
  const { positions, indices, rimSides, lining }: typeof input = input;
  const upper: number[] = [];
  const lower: number[] = [];
  for (let v: number = 0; v < rimSides.length; ++v) {
    const side: number = rimSides[v]!;
    if (side === 1) upper.push(v);
    else if (side === -1) lower.push(v);
  }
  if (upper.length < 2 || lower.length < 2) return null;
  for (const rim of [upper, lower])
    rim.sort((a: number, b: number): number => positions[3 * a + 2]! - positions[3 * b + 2]!);

  // Each commissure closes both lips though `readHumanMouthRimSides` assigns
  // the shared corner vertex to one side. Close both polylines at their shared
  // endpoints so both edges span the whole mouth from corner to corner.
  const upperLine: number[] = [...upper];
  const lowerLine: number[] = [...lower];
  if (positions[3 * upperLine[0]! + 2]! < positions[3 * lowerLine[0]! + 2]!)
    lowerLine.unshift(upperLine[0]!);
  else if (
    positions[3 * lowerLine[0]! +
    2]! <
    positions[3 * upperLine[0]! +
    2]!
  )
    upperLine.unshift(lowerLine[0]!);
  if (
    positions[3 * upperLine[upperLine.length -
    1]! +
    2]! >
    positions[3 * lowerLine[lowerLine.length -
    1]! +
    2]!
  )
    lowerLine.push(upperLine[upperLine.length - 1]!);
  else if (
    positions[3 * lowerLine[lowerLine.length -
    1]! +
    2]! >
    positions[3 * upperLine[upperLine.length -
    1]! +
    2]!
  )
    upperLine.push(lowerLine[lowerLine.length - 1]!);

  // Distances run over the edges near the mouth.
  const farthest: number = Math.max(input.upper.reach, input.lower.reach);
  const edges: number[] = [...upper, ...lower];
  const low: number[] = [Infinity, Infinity, Infinity];
  const high: number[] = [-Infinity, -Infinity, -Infinity];
  for (const v of edges)
    for (let k: number = 0; k < 3; ++k) {
      const x: number = positions[3 * v + k]!;
      low[k] = Math.min(low[k]!, x);
      high[k] = Math.max(high[k]!, x);
    }
  for (let k: number = 0; k < 3; ++k) {
    low[k]! -= 2 * farthest;
    high[k]! += 2 * farthest;
  }
  // Unknown, outside or inside the common box of the two edges.
  const membership: Uint8Array = new Uint8Array(positions.length / 3);
  function near(v: number): boolean {
    if (membership[v] !== 0) return membership[v] === 2;
    for (let k: number = 0; k < 3; ++k) {
      const x: number = positions[3 * v + k]!;
      if (!(x >= low[k]! && x <= high[k]!)) {
        membership[v] = 1;
        return false;
      }
    }
    membership[v] = 2;
    return true;
  }
  type Neighbours = Map<number, number | undefined>;
  const links: Map<number, Neighbours> = new Map();
  const fixedWall: number[] = [];
  function neighbours(v: number): Neighbours {
    let row: Neighbours | undefined = links.get(v);
    if (!row) {
      row = new Map();
      links.set(v, row);
    }
    return row;
  }
  function link(a: number, b: number): void {
    const row: Neighbours = neighbours(a);
    if (row.has(b)) return;
    row.set(b, undefined);
    neighbours(b).set(a, undefined);
  }
  // Proximity selects a whole face. Keep its three corners for the
  // winding walk so the first occurrence of each neighbour stays put.
  for (let t: number = 0; t < indices.length; t += 3) {
    const a: number = indices[t]!;
    const b: number = indices[t + 1]!;
    const c: number = indices[t + 2]!;
    if (near(a) || near(b) || near(c)) {
      link(a, b);
      link(b, c);
      link(c, a);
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
        const row: Neighbours | undefined = links.get(from);
        if (!row) return;
        // The three searches share a rest length in both directions.
        // Measuring here leaves edges beyond all three limits untouched.
        for (const [other, known] of row) {
          let distance: number | undefined = known;
          if (distance === undefined) {
            distance = AutoMovieGeometryMath.hypot(
              positions[3 * other]! - positions[3 * from]!,
              positions[3 * other + 1]! - positions[3 * from + 1]!,
              positions[3 * other + 2]! - positions[3 * from + 2]!,
            );
            row.set(other, distance);
            links.get(other)!.set(from, distance);
          }
          offer(other, distance);
        }
      },
    });
  }
  // A share reads the other edge up to twice the way to its own.
  const above: Float64Array = measure(upper, 2 * farthest);
  const below: Float64Array = measure(lower, 2 * farthest);
  // The box no longer needs its marks. Keep each local lining flag
  // there for the fade, even if there is no fixed tissue in this patch.
  for (const v of links.keys()) {
    const kind: number = lining[v]!;
    membership[v] = kind;
    if (kind === 2) fixedWall.push(v);
  }
  const wall: Float64Array | undefined = fixedWall.length ? measure(fixedWall, farthest) : undefined;

  /** Share of a lip's motion at a distance from its edge. */
  function fade(
    own: number,
    other: number,
    fixed: number | undefined,
    { red, reach }: IHumanLipReach,
  ): number {
    if (own >= reach || fixed === 0) return 0;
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
    const fixed: number | undefined = membership[v] === 0 ? undefined : wall?.[v] ?? Infinity;
    const uFade: number = fade(above[v]!, below[v]!, fixed, input.upper);
    const lFade: number = fade(below[v]!, above[v]!, fixed, input.lower);
    if (uFade !== 0 || lFade !== 0)
      shares.push([v, uFade, lFade, Math.min(above[v]!, below[v]!)]);
  }
  shares.sort(([a], [b]): number => a - b);
  const vertices: number[] = shares.map(([v]): number => v);

  const pair: number[] = [0, 0, 0, 0];

  /** Keep separate lips apart at the places where they cross in this pose. */
  function part(posed: ArrayLike<number>, out: Float64Array): void {
    const { from, to, readPair, ordered } = prepare(posed, "part");
    const stations: number[] = deduplicate(ordered);
    if (stations.length < 2) {
      out.fill(0);
      return;
    }
    const up: number[] = [];
    const down: number[] = [];
    for (const z of stations) {
      const cross: number = readPair(z, pair) ? Math.max(0, pair[3]! - pair[1]!) : 0;
      up.push(HUMAN_LIP_CLOSURE.upper * cross);
      down.push(-(1 - HUMAN_LIP_CLOSURE.upper) * cross);
    }
    const ways: number[][] = [up, down];
    const sums: number[][] = ways.map((way) => accumulate(stations, way));
    const values: Float64Array = new Float64Array(2);
    shares.forEach(([v, uFade, lFade, away], i): void => {
      const z: number = Math.max(from, Math.min(to, posed[3 * v + 2]!));
      sampleHumanLipWays(stations, ways, sums, z, away, values);
      out[3 * i] = 0;
      out[3 * i + 1] = uFade * values[0]! + lFade * values[1]!;
      out[3 * i + 2] = 0;
    });
  }

  /**
   * A closing shape adds to the other shapes at the same vertices. Pair the
   * edges at the same locations on the resting lips for every shape. Pairing
   * them anew in each pose changes the partner of a point as the mouth turns
   * inwards, even dropping a point entirely where the edge folds back.
   */
  function prepareClosure(): IHumanLipSeal["close"] {
    // A point on just one wall closes on the common chord. The material
    // fraction survives a bend or reversal in lateral position.
    const split = input.materialRim?.splits ?? [];
    const output = new Map<number, number>();
    if (split.length) vertices.forEach((v, i) => output.set(v, i));
    const row: Map<number, number> = new Map(edges.map((v, i) => [v, i]));
    const lateral: number[] = edges.map((v) => positions[3 * v + 2]!);
    const stations: number[] = deduplicate([...lateral].sort((a, b) => a - b));
    if (stations.length < 2) return (_, out): void => { out.fill(0); };
    const first: number = stations[0]!;
    const last: number = stations.at(-1)!;
    const z: number[] = vertices.map((v) => Math.max(first, Math.min(last, positions[3 * v + 2]!)));
    const knot: Map<number, number> = new Map(stations.map((value, i) => [value, i]));
    const rim: [number, number, number][] = [];
    const tissue: number[] = [];
    vertices.forEach((v, i) => {
      const edge: number | undefined = row.get(v);
      const station: number | undefined = knot.get(z[i]!);
      if (edge !== undefined && station !== undefined) rim.push([i, edge, station]);
      else tissue.push(i);
    });
    const top = prepareSamples(upperLine.map((v) => row.get(v)!), lateral, stations);
    const bottom = prepareSamples(lowerLine.map((v) => row.get(v)!), lateral, stations);
    const rimEdge: number = Math.max(
      medianRimEdgeLength(positions, upperLine),
      medianRimEdgeLength(positions, lowerLine),
    );
    const bandwidth: number = Math.min(
      SEAM_SMOOTH_EDGES * rimEdge,
      SEAM_SMOOTH_SPAN * (last - first),
    );
    const smooth = prepareSmoothing(stations, bandwidth >= SEAM_SMOOTH_MIN_EDGES * rimEdge ? bandwidth : 0);

    return (posed: ArrayLike<number>, out: Float64Array): void => {
      const ways: number[][] = [];
      for (let axis: number = 0; axis < 3; ++axis) {
        // Interpolate lateral travel, preserving an unchanged span exactly.
        const values: number[] = edges.map((v, i) =>
          posed[3 * v + axis]! - (axis === 2 ? lateral[i]! : 0),
        );
        const u: number[] = top(values);
        const l: number[] = bottom(values);
        // ESTIMATE: split the lateral slip equally. This minimizes the sum
        // of the two squared lateral corrections. Keep the measured closing
        // shares in the sagittal plane.
        const share: number = axis === 2 ? 0.5 : HUMAN_LIP_CLOSURE.upper;
        const seam: number[] = smooth(u.map((x, k) => (1 - share) * x + share * l[k]!));
        // Several vertices can share a resting station. Each travels
        // from its own position, even when a fold separates them.
        for (const [i, edge, station] of rim)
          out[3 * i + axis] = seam[station]! - values[edge]!;
        ways.push(seam.map((x, k) => x - u[k]!), seam.map((x, k) => x - l[k]!));
      }
      const sums: number[][] = ways.map((way) => accumulate(stations, way));
      const values: Float64Array = new Float64Array(6);
      for (const i of tissue) {
        const [, uFade, lFade, away] = shares[i]!;
        sampleHumanLipWays(stations, ways, sums, z[i]!, away, values);
        for (let axis: number = 0; axis < 3; ++axis)
          out[3 * i + axis] = uFade * values[2 * axis]! + lFade * values[2 * axis + 1]!;
      }
      for (const [v, a, b, t] of split) {
        const i = output.get(v);
        if (i === undefined) continue;
        const first = output.get(a);
        const last = output.get(b);
        for (let k = 0; k < 3; ++k) {
          const start = posed[3 * a + k]! + (first === undefined ? 0 : out[3 * first + k]!);
          const end = posed[3 * b + k]! + (last === undefined ? 0 : out[3 * last + k]!);
          out[3 * i + k] = (1 - t) * start + t * end - posed[3 * v + k]!;
        }
      }
    };
  }
  let closure: IHumanLipSeal["close"] | undefined;

  /** Include every station where the nearest pair can change. */
  function prepare(posed: ArrayLike<number>, metric: "part" | "crossing" | "separation") {
    const top = prepareEdge(posed, input.materialRim?.upper ?? upperLine);
    const bottom = prepareEdge(posed, input.materialRim?.lower ?? lowerLine);
    const from: number = Math.max(top.low, bottom.low);
    const to: number = Math.min(top.high, bottom.high);
    const ordered: number[] = [...new Set([...top.stations, ...bottom.stations])]
      .filter((z) => z >= from && z <= to).sort((a, b) => a - b);
    function readPair(z: number, out: number[]): boolean {
      const upperHits = top.at(z);
      const lowerHits = bottom.at(z);
      // On a heavily folded edge only the predecessor and successor in
      // height can win. Keep the first segment at equal heights.
      const byHeight = lowerHits.length > 2 ? [...lowerHits.keys()].sort(
        (a, b) => lowerHits[a]![1] - lowerHits[b]![1],
      ).filter((at, i, all) => !i || lowerHits[at]![1] !== lowerHits[all[i - 1]!]![1]) : undefined;
      let best: number | undefined;
      for (const [x, y] of upperHits) {
        let near = lowerHits;
        if (byHeight) {
          let low: number = 0;
          let high: number = byHeight.length;
          while (low < high) {
            const mid: number = (low + high) >> 1;
            if (lowerHits[byHeight[mid]!]![1] < y) low = mid + 1;
            else high = mid;
          }
          near =
            byHeight.slice(Math.max(0, low - 1), low + 1).sort((a, b) => a - b).map((
            i,
          ) => lowerHits[i]!);
        }
        for (const [otherX, otherY] of near) {
          const distance: number = Math.abs(y - otherY);
          if (best !== undefined && distance >= best) continue;
          best = distance;
          out[0] = x;
          out[1] = y;
          out[2] = otherX;
          out[3] = otherY;
        }
      }
      return best !== undefined;
    }
    const limit = splitFolds(top, bottom, ordered, metric);
    return { from, to, ordered, readPair, top, bottom, limit };
  }

  return {
    vertices,
    edges,
    crossing: (posed: ArrayLike<number>): number => {
      const { ordered, readPair, limit } = prepare(posed, "crossing");
      let worst: number = limit;
      for (const z of ordered) {
        if (readPair(z, pair)) worst = Math.max(worst, pair[3]! - pair[1]!);
      }
      return worst;
    },
    separation: (posed: ArrayLike<number>): number => {
      const { ordered, readPair, top, bottom, limit } = prepare(posed, "separation");
      let worst: number = limit;
      for (const z of ordered)
        if (readPair(z, pair)) worst = Math.max(worst,
          AutoMovieGeometryMath.hypot(pair[0]! - pair[2]!, pair[1]! - pair[3]!));
      return foldedDistance(top, bottom, foldedDistance(bottom, top, worst));
    },
    part,
    close: (posed: ArrayLike<number>, out: Float64Array): void => {
      closure ??= prepareClosure();
      closure(posed, out);
    },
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

/** Linear interpolation on one resting lip over the knots of both lips. */
function prepareSamples(
  line: readonly number[],
  lateral: readonly number[],
  stations: readonly number[],
): (values: readonly number[]) => number[] {
  let next: number = 0;
  const spans = stations.map((z) => {
    while (next < line.length - 1 && lateral[line[next]!]! < z) ++next;
    const b: number = line[next]!;
    if (!next || lateral[b] === z) return { a: b, b, t: 0 };
    const a: number = line[next - 1]!;
    return { a, b, t: (z - lateral[a]!) / (lateral[b]! - lateral[a]!) };
  });
  return (values) => spans.map(({ a, b, t }) => values[a]! + t * (values[b]! - values[a]!));
}

/** Skip coincident lateral stations before taking slopes or integrating. */
function deduplicate(ordered: readonly number[]): number[] {
  const stations: number[] = [];
  for (const z of ordered) {
    const prev: number | undefined = stations.at(-1);
    if (prev === undefined || z - prev > 1e-9) stations.push(z);
  }
  return stations;
}

/**
 * Fit the same local quadratics on the resting lips for every coordinate
 * of every pose (Cleveland 1979 LOESS). Only the ordinates change, so the
 * constant coefficient at each station is one fixed row of weights.
 */
function prepareSmoothing(
  stations: readonly number[],
  bandwidth: number,
): (values: readonly number[]) => number[] {
  const n: number = stations.length;
  if (n < 5 || bandwidth <= 0) return (values) => [...values];
  const windows = stations.map((z0, k) => {
    let lo: number = k;
    while (lo > 0 && z0 - stations[lo - 1]! < bandwidth) --lo;
    let hi: number = k;
    while (hi + 1 < n && stations[hi + 1]! - z0 < bandwidth) ++hi;
    if (hi - lo + 1 < SEAM_SMOOTH_MIN_SAMPLES) return undefined;
    let s0: number = 0;
    let s1: number = 0;
    let s2: number = 0;
    let s3: number = 0;
    let s4: number = 0;
    const weights: number[] = [];
    for (let j: number = lo; j <= hi; ++j) {
      const x: number = (stations[j]! - z0) / bandwidth;
      const u: number = Math.abs(x);
      const oneMinus: number = 1 - u * u * u;
      const w: number = oneMinus * oneMinus * oneMinus;
      weights.push(w);
      const x2: number = x * x;
      s0 += w;
      s1 += w * x;
      s2 += w * x2;
      s3 += w * x2 * x;
      s4 += w * x2 * x2;
    }
    const c00: number = s2 * s4 - s3 * s3;
    const c01: number = s3 * s2 - s1 * s4;
    const c02: number = s1 * s3 - s2 * s2;
    const det: number = s0 * c00 + s1 * c01 + s2 * c02;
    if (Math.abs(det) <= 1e-18 * s0 * s2 * s4) return undefined;
    for (let j: number = lo; j <= hi; ++j) {
      const x: number = (stations[j]! - z0) / bandwidth;
      weights[j - lo]! *= (c00 + x * c01 + x * x * c02) / det;
    }
    return { lo, weights };
  });
  return (values) => windows.map((window, k) => {
    if (!window) return values[k]!;
    const { lo, weights } = window;
    let sum: number = 0;
    for (let j: number = 0; j < weights.length; ++j)
      sum += weights[j]! * values[lo + j]!;
    return sum;
  });
}

/** How far a lip's motion runs on the skin, metres from its edge. */
interface IHumanLipReach {
  /** Height of the red, which moves whole. */
  red: number;

  /** Where the motion ends. */
  reach: number;
}

/** The integral of a broken line from its first station to each of them. */
function accumulate(
  stations: readonly number[],
  values: readonly number[],
): number[] {
  let sum: number = 0;
  return stations.map((z: number, k: number): number => {
    if (k > 0) sum += (z - stations[k - 1]!) * (values[k]! + values[k - 1]!) / 2;
    return sum;
  });
}

/** Walk the posed edge once for ascending lateral queries. A folded
 * edge keeps all its crossings in the original order for ties. */
function prepareEdge(posed: ArrayLike<number>, edge: readonly number[]) {
  const points = edge.map(
    (v) => [posed[3 * v]!, posed[3 * v + 1]!, posed[3 * v + 2]!] as const,
  );
  const stations = points.map((point) => point[2]);
  const backwards: boolean = stations[0]! > stations[stations.length - 1]!;
  if (backwards) {
    stations.reverse();
    points.reverse();
  }
  const segments = prepareHumanLipSegments(stations);
  const hits: [number, number][] = [];
  function at(z: number): readonly [number, number][] {
    hits.length = 0;
    for (const k of segments.at(z)) {
      const [x, y, a] = points[backwards ? k : k - 1]!;
      const [u, v, b] = points[backwards ? k - 1 : k]!;
      if (a === b) {
        if (backwards) hits.push([u, v], [x, y]);
        else hits.push([x, y], [u, v]);
        continue;
      }
      const t: number = (z - a) / (b - a);
      hits.push([x + t * (u - x), y + t * (v - y)]);
    }
    return backwards ? hits.reverse() : hits;
  }
  function span(z: number, next: number): IGap[] {
    const rows: IGap[] = [];
    for (const k of segments.at(z)) {
      const [x, y, a] = points[backwards ? k : k - 1]!;
      const [u, v, b] = points[backwards ? k - 1 : k]!;
      if (Math.max(a, b) < next) continue;
      const start = (z - a) / (b - a);
      const end = (next - a) / (b - a);
      rows.push({
        x0: x + start * (u - x), y0: y + start * (v - y),
        x1: x + end * (u - x), y1: y + end * (v - y),
      });
    }
    return backwards ? rows.reverse() : rows;
  }
  return {
    stations, points, span, restart: segments.restart,
    lowFold: segments.lowFold, highFold: segments.highFold,
    low: Math.min(...stations),
    high: Math.max(...stations),
    at,
  };
}

/** One affine difference (lower minus upper) on a station interval. */
interface IGap {
  readonly y0: number;
  readonly y1: number;
  readonly x0: number;
  readonly x1: number;
}

interface IPiece {
  readonly gap: IGap;
  end: number;
}

/**
 * Merge the lower envelopes of absolute height. Each overlap has at most
 * two changes of owner, at roots of the sum or difference. Keep the earlier
 * authored pair over a whole tied interval.
 */
function nearest(gaps: readonly IGap[], start = 0, end = gaps.length): IPiece[] {
  if (end - start === 1) return [{ gap: gaps[start]!, end: 1 }];
  const mid = (start + end) >>> 1;
  const left = nearest(gaps, start, mid);
  const right = nearest(gaps, mid, end);
  const result: IPiece[] = [];
  let from = 0;
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    const a = left[i]!;
    const b = right[j]!;
    const to = Math.min(a.end, b.end);
    const p = a.gap;
    const q = b.gap;
    const cuts = [to];
    for (const sign of [-1, 1]) {
      const u = p.y0 + sign * q.y0;
      const v = p.y1 + sign * q.y1;
      if (u === v) continue;
      const t = u / (u - v);
      if (from < t && t < to) cuts.push(t);
    }
    for (const next of cuts.sort((x, y) => x - y)) {
      if (from === next) continue;
      const t = (from + next) / 2;
      const gap = Math.abs((1 - t) * p.y0 + t * p.y1) <= Math.abs((1 - t) * q.y0 + t * q.y1)
        ? p : q;
      const last = result.at(-1);
      if (last?.gap === gap) last.end = next;
      else result.push({ gap, end: next });
      from = next;
    }
    if (a.end === to) ++i;
    if (b.end === to) ++j;
  }
  return result;
}

/**
 * Split a folded span at changes of the nearest pair. At a switch or
 * turning station the exact tie may select a different point from either
 * one-sided limit. A linear height and the norm of a linear vector take
 * their maxima at the ends of each piece.
 */
function splitFolds(
  top: ReturnType<typeof prepareEdge>,
  bottom: ReturnType<typeof prepareEdge>,
  ordered: number[],
  metric: "crossing" | "separation" | "part",
): number {
  const low = Math.min(top.lowFold, bottom.lowFold);
  const high = Math.max(top.highFold, bottom.highFold);
  if (low > high) return 0;
  const extra: number[] = [];
  let worst = 0;
  for (let i = 1; i < ordered.length; ++i) {
    const z = ordered[i - 1]!;
    const next = ordered[i]!;
    if (next < low || z > high) continue;
    const upper = top.span(z, next);
    const lower = bottom.span(z, next);
    if (!upper.length || !lower.length) continue;
    const gaps: IGap[] = [];
    for (const a of upper)
      for (const b of lower)
        gaps.push({ y0: b.y0 - a.y0, y1: b.y1 - a.y1, x0: b.x0 - a.x0, x1: b.x1 - a.x1 });
    let start = 0;
    for (const { gap, end } of nearest(gaps)) {
      if (end < 1) {
        const cut = z + end * (next - z);
        if (cut > z && cut < next && cut !== extra.at(-1)) extra.push(cut);
      }
      if (metric !== "part")
        for (const t of [start, end]) {
          const height = (1 - t) * gap.y0 + t * gap.y1;
          worst = Math.max(worst, metric === "crossing" ? height :
            AutoMovieGeometryMath.hypot((1 - t) * gap.x0 + t * gap.x1, height));
        }
      start = end;
    }
  }
  top.restart();
  bottom.restart();
  if (extra.length) {
    for (const cut of extra) ordered.push(cut);
    ordered.sort((a, b) => a - b);
  }
  return worst;
}

/**
 * The pair nearest in height decides crossing. Where the rim turns back,
 * another point at that same station can still stand away from the other
 * lip. Test those vertices against the opposite segments in three dimensions.
 */
function foldedDistance(
  edge: ReturnType<typeof prepareEdge>,
  other: ReturnType<typeof prepareEdge>,
  worst: number,
): number {
  if (edge.lowFold > edge.highFold) return worst;
  const points = other.points.map(([x, y, z]) => ({ x, y, z }));
  const segments = points.slice(1).map((end, k) =>
    AutoMovieGeometryMath.preparePointSegmentDistance(points[k]!, end),
  );
  for (const [x, y, z] of edge.points) {
    if (z < edge.lowFold || z > edge.highFold) continue;
    const point = { x, y, z };
    let nearest: number = Infinity;
    for (let k: number = 0; k < segments.length && nearest > worst; ++k) {
      const a: number = points[k]!.z;
      const b: number = points[k + 1]!.z;
      if (z - nearest > Math.max(a, b) || z + nearest < Math.min(a, b)) continue;
      nearest = Math.min(nearest, segments[k]!(point));
    }
    worst = Math.max(worst, nearest);
  }
  return worst;
}
