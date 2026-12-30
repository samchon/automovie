import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { midpoint } from "../scalar-arithmetic/scalarArithmetic/midpoint";
import type { IImplicitInBetweenSample } from "./IImplicitInBetweenSample";
import type { IImplicitInBetweenSpec } from "./IImplicitInBetweenSpec";
import type { IImplicitInBetweenWaveRequest } from "./IImplicitInBetweenWaveRequest";

/**
 * Bake adaptive in-between samples for one or more independent angle domains
 * in lockstep waves, producing results bit-identical to baking each spec
 * independently.
 *
 * The first wave requests each spec's endpoints and, when `limit > 2`, its
 * midpoint and two quarter angles. Later waves split the worst interval of
 * each unconverged spec and request its four child quarter angles. Return
 * samples in request order to preserve the spec and interval order. A point
 * rounded to an endpoint reuses that sample instead of requesting it again.
 */
export function bakeImplicitInBetweensBatch(
  specs: readonly IImplicitInBetweenSpec[],
  evaluateWave: (
    requests: readonly IImplicitInBetweenWaveRequest[],
  ) => readonly { vertices: Int32Array; shifts: Float64Array }[],
  ownsSamples: boolean = false,
): IImplicitInBetweenSample[][] {
  if (specs.length === 0) return [];
  for (const { from, to } of specs) {
    // Opposite finite endpoints can overflow their angle span.
    if (from < to && to - from !== Infinity) continue;
    throw new Error("In-betweens need an increasing angle range.");
  }

  // A point is either retained from a previous wave or an index into this one.
  // When rounding leaves no new angle between two samples, reuse the endpoint.
  type Point = IImplicitInBetweenSample | number;
  const kept = specs.map((): IImplicitInBetweenSample[] => []);
  const pending = specs.map((): IInterval[] => []);
  let requests: IImplicitInBetweenWaveRequest[] = [];
  const plans: {
    spec: number; low: Point; middle: Point; high: Point; left: Point; right: Point;
  }[] = [];

  function request(specIndex: number, angle: number): number {
    return requests.push({ specIndex, angle }) - 1;
  }
  function bisect(spec: number, low: Point, high: Point): Point {
    const a = typeof low === "number" ? requests[low]!.angle : low.angle;
    const b = typeof high === "number" ? requests[high]!.angle : high.angle;
    const angle = midpoint(a, b);
    return angle === a ? low : angle === b ? high : request(spec, angle);
  }
  function plan(spec: number, low: Point, middle: Point, high: Point): void {
    if (middle === low || middle === high) return;
    plans.push({
      spec, low, middle, high,
      left: bisect(spec, low, middle),
      right: bisect(spec, middle, high),
    });
  }
  const starts = specs.map(({ from, to, limit }, spec) => {
    const low = request(spec, from);
    const high = request(spec, to);
    if (limit > 2) plan(spec, low, bisect(spec, low, high), high);
    return low;
  });
  let initial = true;
  for (;;) {
    const wave = requests.length ? evaluateWave(requests) : [];
    if (wave.length !== requests.length)
      throw new RangeError("Every requested skin angle needs one displacement.");
    const samples = requests.map(({ angle }, i) => {
      const raw = wave[i]!;
      return ownsSamples
        ? { angle, vertices: raw.vertices, shifts: raw.shifts }
        : toSample(angle, raw);
    });
    const read = (point: Point): IImplicitInBetweenSample =>
      typeof point === "number" ? samples[point]! : point;
    if (initial) {
      starts.forEach((start, spec) => kept[spec]!.push(read(start), read(start + 1)));
      initial = false;
    }
    for (const { spec, low, middle, high, left, right } of plans)
      pending[spec]!.push(buildInterval(read(low), read(middle), read(high), read(left), read(right)));
    plans.length = 0;
    requests = [];

    for (let s = 0; s < specs.length; ++s) {
      const list = pending[s]!;
      if (!list.length) continue;
      const { tolerance, limit } = specs[s]!;
      let worst = 0;
      for (let i = 1; i < list.length; ++i)
        if (list[i]!.error > list[worst]!.error) worst = i;
      const interval = list[worst]!;
      if (interval.error <= tolerance) {
        list.length = 0;
        continue;
      }
      list.splice(worst, 1);
      kept[s]!.push(interval.middle);
      if (kept[s]!.length >= limit) {
        list.length = 0;
        continue;
      }
      plan(s, interval.low, interval.left, interval.middle);
      plan(s, interval.middle, interval.right, interval.high);
    }
    // A split can exhaust the representable angles while other intervals remain.
    if (!plans.length && !pending.some((list) => list.length)) break;
  }

  for (let s: number = 0; s < specs.length; ++s)
    kept[s]!.sort(
      (a: IImplicitInBetweenSample, b: IImplicitInBetweenSample): number =>
        a.angle - b.angle,
    );
  return kept;
}

interface IInterval {
  readonly low: IImplicitInBetweenSample;
  readonly middle: IImplicitInBetweenSample;
  readonly high: IImplicitInBetweenSample;
  readonly left: IImplicitInBetweenSample;
  readonly right: IImplicitInBetweenSample;
  readonly error: number;
}

function toSample(
  angle: number,
  raw: { vertices: Int32Array; shifts: Float64Array },
): IImplicitInBetweenSample {
  return { angle, vertices: raw.vertices.slice(), shifts: raw.shifts.slice() };
}

function buildInterval(
  low: IImplicitInBetweenSample,
  middle: IImplicitInBetweenSample,
  high: IImplicitInBetweenSample,
  left: IImplicitInBetweenSample,
  right: IImplicitInBetweenSample,
): IInterval {
  // Rounding at the ends of the binary64 range can move a quarter
  // to an endpoint. Measure the chord at the actual sampled angle.
  const span = high.angle - low.angle;
  const errorAt = (point: IImplicitInBetweenSample): number =>
    point === low || point === high ? 0 :
      deviation(low, high, (point.angle - low.angle) / span, point);
  return {
    low,
    middle,
    high,
    left,
    right,
    error: Math.max(
      errorAt(left),
      errorAt(middle),
      errorAt(right),
      onsetKinkError(low, left, middle, right, high),
    ),
  };
}

/**
 * Largest distance between a sample and its ends' interpolation at `share`.
 *
 * The vertex lists of every sample increase strictly, so the per-vertex
 * weighted sum is a three-way merge with no per-vertex allocation. Each
 * vertex accumulates in the fixed source order `low`, `high`, `inner` —
 * bit-identical to the map accumulation it replaces.
 */
function deviation(
  low: IImplicitInBetweenSample,
  high: IImplicitInBetweenSample,
  share: number,
  inner: IImplicitInBetweenSample,
): number {
  const wl: number = 1 - share;
  const wh: number = share;
  const wi: number = -1;
  const lv: Int32Array = low.vertices;
  const hv: Int32Array = high.vertices;
  const iv: Int32Array = inner.vertices;
  let li: number = 0;
  let hi: number = 0;
  let ii: number = 0;
  let worst: number = 0;
  for (;;) {
    let next: number = -1;
    if (li < lv.length) next = lv[li]!;
    if (hi < hv.length && (next < 0 || hv[hi]! < next)) next = hv[hi]!;
    if (ii < iv.length && (next < 0 || iv[ii]! < next)) next = iv[ii]!;
    if (next < 0) break;
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    while (li < lv.length && lv[li] === next) {
      x += wl * low.shifts[3 * li]!;
      y += wl * low.shifts[3 * li + 1]!;
      z += wl * low.shifts[3 * li + 2]!;
      ++li;
    }
    while (hi < hv.length && hv[hi] === next) {
      x += wh * high.shifts[3 * hi]!;
      y += wh * high.shifts[3 * hi + 1]!;
      z += wh * high.shifts[3 * hi + 2]!;
      ++hi;
    }
    while (ii < iv.length && iv[ii] === next) {
      x += wi * inner.shifts[3 * ii]!;
      y += wi * inner.shifts[3 * ii + 1]!;
      z += wi * inner.shifts[3 * ii + 2]!;
      ++ii;
    }
    worst = Math.max(worst, hypotBinary64(x, y, z));
  }
  return worst;
}

/**
 * Estimate the chord error at a contact-onset kink lying between consecutive
 * quarter samples without extra evaluations. When a vertex is inactive at one
 * endpoint (`0`) and active at the other (`H`), extrapolating the active
 * secant back to zero locates the kink `t*` inside the inactive-to-active
 * quarter where the linear chord `(0, 0) -> (1, H)` peaks at `t* * H`.
 */
function onsetKinkError(
  s0: IImplicitInBetweenSample,
  s1: IImplicitInBetweenSample,
  s2: IImplicitInBetweenSample,
  s3: IImplicitInBetweenSample,
  s4: IImplicitInBetweenSample,
): number {
  let worst: number = 0;
  const span = s4.angle - s0.angle;
  const left = (s1.angle - s0.angle) / span;
  const middle = (s2.angle - s0.angle) / span;
  const right = (s3.angle - s0.angle) / span;
  const up: Int32Array = new Int32Array(4);
  const v4: Int32Array = s4.vertices;
  for (let p: number = 0; p < v4.length; ++p) {
    const v: number = v4[p]!;
    if (p + 1 < v4.length && v4[p + 1] === v) continue;
    const h: number = magnitude(s4, p);
    if (magnitudeAt(s0, up, 0, v) > 0 || h <= 0) continue;
    const y1: number = magnitudeAt(s1, up, 1, v);
    const y2: number = magnitudeAt(s2, up, 2, v);
    const y3: number = magnitudeAt(s3, up, 3, v);
    if (y2 === 0 && y3 > 0 && h > y3) {
      const tStar: number = right - ((1 - right) * y3) / (h - y3);
      if (tStar > middle && tStar < right) worst = Math.max(worst, tStar * h);
    } else if (y1 === 0 && y2 > 0 && y3 > y2) {
      const tStar: number = middle - ((right - middle) * y2) / (y3 - y2);
      if (tStar > left && tStar < middle) worst = Math.max(worst, tStar * h);
    } else if (y3 === 0) {
      worst = Math.max(worst, ((1 + right) / 2) * h);
    }
  }
  const down: Int32Array = new Int32Array(4);
  const v0: Int32Array = s0.vertices;
  for (let p: number = 0; p < v0.length; ++p) {
    const v: number = v0[p]!;
    if (p + 1 < v0.length && v0[p + 1] === v) continue;
    const h: number = magnitude(s0, p);
    if (magnitudeAt(s4, down, 3, v) > 0 || h <= 0) continue;
    const y1: number = magnitudeAt(s1, down, 0, v);
    const y2: number = magnitudeAt(s2, down, 1, v);
    const y3: number = magnitudeAt(s3, down, 2, v);
    if (y2 === 0 && y1 > 0 && h > y1) {
      const tStar: number = left + (left * y1) / (h - y1);
      if (tStar > left && tStar < middle) worst = Math.max(worst, (1 - tStar) * h);
    } else if (y3 === 0 && y2 > 0 && y1 > y2) {
      const tStar: number = middle + ((middle - left) * y2) / (y1 - y2);
      if (tStar > middle && tStar < right) worst = Math.max(worst, (1 - tStar) * h);
    } else if (y1 === 0) {
      worst = Math.max(worst, (1 - left / 2) * h);
    }
  }
  return worst;
}

/** Displacement magnitude of a sample's vertex at packed offset `at`. */
function magnitude(s: IImplicitInBetweenSample, at: number): number {
  return hypotBinary64(
    s.shifts[3 * at]!,
    s.shifts[3 * at + 1]!,
    s.shifts[3 * at + 2]!,
  );
}

/**
 * Displacement magnitude of vertex `v` in `s`, zero when absent. `cursors[k]`
 * only advances because the queried vertices increase strictly along the
 * caller's walk.
 */
function magnitudeAt(
  s: IImplicitInBetweenSample,
  cursors: Int32Array,
  k: number,
  v: number,
): number {
  const vs: Int32Array = s.vertices;
  let at: number = cursors[k]!;
  while (at < vs.length && vs[at]! < v) ++at;
  cursors[k] = at;
  return at < vs.length && vs[at] === v ? magnitude(s, at) : 0;
}
