import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { binary64SumProductsSign } from "../binary64/binary64SumProductsSign";
import { midpoint } from "../scalar-arithmetic/scalarArithmetic/midpoint";
import { upperSum } from "../shape-separation/upperSum";
import type { IImplicitInBetweenSample } from "./IImplicitInBetweenSample";
import type { IImplicitInBetweenSpec } from "./IImplicitInBetweenSpec";
import type { IImplicitInBetweenWaveRequest } from "./IImplicitInBetweenWaveRequest";

/**
 * Bake adaptive in-between samples for one or more independent angle domains
 * in lockstep waves, producing results bit-identical to baking each spec
 * independently.
 *
 * The first wave requests each spec's endpoints and, when the speed leaves
 * the span open and `limit > 2`, its midpoint and two quarter angles.
 * Later waves split the worst interval of
 * each unconverged spec and request its four child quarter angles. Return
 * samples in request order to preserve the spec and interval order. A point
 * rounded to an endpoint reuses that sample instead of requesting it again.
 *
 * Without a stated speed the tolerance is met at the angles that were read, and between them the
 * displacement is not known. A span that the limit leaves above the tolerance at
 * such an angle states that error in `missed` of its first sample. Where a vertex
 * starts to move between two read angles, the error at that onset is estimated. The
 * estimate asks for a split as a read error does, and `missed` states the greater of the two.
 *
 * A displacement of at most the speed `L` lies within `L t g` of one end of a gap `g` and within
 * `L (1 - t) g` of the other, so it leaves the line between them by at most `2 t (1 - t) L g`,
 * which is no more than `L g / 2`. The line of the span leaves that line by no more than its
 * errors at the two ends. So a stated speed bounds the error at every angle by the
 * greatest read error and half of the way over the widest gap, and takes the place of the estimate.
 */
export function bakeImplicitInBetweensBatch(
  specs: readonly IImplicitInBetweenSpec[],
  evaluateWave: (
    requests: readonly IImplicitInBetweenWaveRequest[],
  ) => readonly { vertices: Int32Array; shifts: Float64Array }[],
  ownsSamples: boolean = false,
): IImplicitInBetweenSample[][] {
  if (specs.length === 0) return [];
  for (const { from, to, speed } of specs) {
    if (speed !== undefined && speed < 0)
      throw new RangeError("A displacement speed must be nonnegative.");
    // Opposite finite endpoints can overflow their angle span.
    if (from < to && to - from !== Infinity) continue;
    throw new Error("In-betweens need an increasing angle range.");
  }

  // A point is either retained from a previous wave or an index into this one.
  // When rounding leaves no new angle between two samples, reuse the endpoint.
  type Point = IImplicitInBetweenSample | number;
  const kept = specs.map((): IImplicitInBetweenSample[] => []);
  const pending = specs.map((): IInterval[] => []);
  /** Error of the span from a sample to the next one, where it stays above the tolerance. */
  const missed: Map<IImplicitInBetweenSample, number> = new Map();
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
  const starts = specs.map(({ from, to, limit, speed, tolerance }, spec) => {
    const low = request(spec, from);
    const high = request(spec, to);
    const bound: number = speed === undefined ? Infinity : drift(from, to, speed);
    if (limit > 2 && (speed === undefined || bound > tolerance))
      plan(spec, low, bisect(spec, low, high), high);
    return { low, bound };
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
      starts.forEach(({ low: start, bound }, spec) => {
        const low = read(start);
        const high = read(start + 1);
        kept[spec]!.push(low, high);
        const middle = midpoint(low.angle, high.angle);
        const { limit, speed, tolerance } = specs[spec]!;
        const adjacent: boolean = middle === low.angle || middle === high.angle;
        if ((limit <= 2 || adjacent) && (!adjacent || speed !== undefined) && bound > tolerance)
          missed.set(low, bound);
      });
      initial = false;
    }
    for (const { spec, low, middle, high, left, right } of plans)
      pending[spec]!.push(
        buildInterval(read(low), read(middle), read(high), read(left), read(right), specs[spec]!.speed),
      );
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
        const { low, left, middle, right, high, between } = interval;
        const spans: readonly (readonly [IImplicitInBetweenSample, number])[] = [
          [low, between.lower(chordError(low, left, middle))],
          [middle, between.upper(chordError(middle, right, high))],
          ...list.map((one) => [one.low, one.error] as const),
        ];
        for (const [from, error] of spans) if (error > tolerance) missed.set(from, error);
        list.length = 0;
        continue;
      }
      const speed = specs[s]!.speed;
      for (const [low, middle, high] of [
        [interval.low, interval.left, interval.middle],
        [interval.middle, interval.right, interval.high],
      ] as const) {
        if (speed !== undefined) {
          const bound: number = drift(low.angle, high.angle, speed);
          if (bound <= tolerance) continue;
          if (middle === low || middle === high) {
            missed.set(low, bound);
            continue;
          }
        }
        plan(s, low, middle, high);
      }
    }
    // A split can exhaust the representable angles while other intervals remain.
    if (!plans.length && !pending.some((list) => list.length)) break;
  }

  return kept.map((samples) =>
    samples
      .sort((a, b) => a.angle - b.angle)
      .map((sample) => {
        const error: number | undefined = missed.get(sample);
        return error === undefined ? sample : { ...sample, missed: error };
      }),
  );
}

interface IInterval {
  readonly low: IImplicitInBetweenSample;
  readonly middle: IImplicitInBetweenSample;
  readonly high: IImplicitInBetweenSample;
  readonly left: IImplicitInBetweenSample;
  readonly right: IImplicitInBetweenSample;

  /** What the angles between the read ones add to the errors that were read. */
  readonly between: IBetweenError;

  /** Greatest error of the interval, at the read angles and between them. */
  readonly error: number;
}

/** Greatest error in metres of a line, from the greatest one that was read at it. */
interface IBetweenError {
  /** Of the line over the whole interval. */
  readonly whole: (read: number) => number;

  /** Of the line between the low sample and the middle one. */
  readonly lower: (read: number) => number;

  /** Of the line between the middle sample and the high one. */
  readonly upper: (read: number) => number;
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
  speed: number | undefined,
): IInterval {
  const errorAt = (point: IImplicitInBetweenSample): number =>
    chordError(low, point, high);
  const between: IBetweenError = speed === undefined
    ? onsetKinkError(low, left, middle, right, high)
    : boundBetween([low, left, middle, right, high], speed);
  return {
    low,
    middle,
    high,
    left,
    right,
    between,
    error: between.whole(Math.max(errorAt(left), errorAt(middle), errorAt(right))),
  };
}

/** What a stated speed adds between five samples. */
function boundBetween(
  samples: readonly IImplicitInBetweenSample[],
  speed: number,
): IBetweenError {
  const lower: number = wayBetween(samples.slice(0, 3), speed);
  const upper: number = wayBetween(samples.slice(2), speed);
  return {
    whole: (read) => upperSum(read, Math.max(lower, upper)),
    lower: (read) => upperSum(read, lower),
    upper: (read) => upperSum(read, upper),
  };
}

/** Half of the way that a speed covers over the widest gap between neighbouring samples. */
function wayBetween(
  samples: readonly IImplicitInBetweenSample[],
  speed: number,
): number {
  let widest: number = 0;
  for (let i: number = 1; i < samples.length; ++i)
    widest = Math.max(widest, upperSum(samples[i]!.angle, -samples[i - 1]!.angle));
  return drift(0, widest, speed);
}

/** Enclose half the travel without widening an exactly representable tolerance tie. */
function drift(from: number, to: number, speed: number): number {
  if (speed === 0 || from === to) return 0;
  const gap: number = upperSum(to, -from);
  // Halve the larger operand before multiplication to avoid overflow and premature underflow.
  if (gap === Infinity || speed === Infinity) return Infinity;
  const value: number = (Math.max(gap, speed) / 2) * Math.min(gap, speed);
  if (value === Infinity) return Infinity;
  if (binary64SumProductsSign([[gap, speed], [-2, value]]) !== 1) return value;
  return value === Number.MAX_VALUE ? Infinity : adjacentFloat64(value, true);
}

/**
 * Error of the line between two samples at a point that was read between them.
 *
 * Rounding at the ends of the binary64 range can move a point to an end, so
 * the line is measured at the angle that was read.
 */
function chordError(
  low: IImplicitInBetweenSample,
  point: IImplicitInBetweenSample,
  high: IImplicitInBetweenSample,
): number {
  return point === low || point === high ? 0 :
    deviation(low, high, (point.angle - low.angle) / (high.angle - low.angle), point);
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
 * quarter where the linear chord `(0, 0) -> (1, H)` peaks at `t* * H`. The chord of the
 * half that holds the kink runs over that half alone, so its estimate is smaller. The
 * other half has no kink.
 */
function onsetKinkError(
  s0: IImplicitInBetweenSample,
  s1: IImplicitInBetweenSample,
  s2: IImplicitInBetweenSample,
  s3: IImplicitInBetweenSample,
  s4: IImplicitInBetweenSample,
): IBetweenError {
  let whole: number = 0;
  let lower: number = 0;
  let upper: number = 0;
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
      if (tStar > middle && tStar < right) {
        whole = Math.max(whole, tStar * h);
        upper = Math.max(upper, ((tStar - middle) / (1 - middle)) * h);
      }
    } else if (y1 === 0 && y2 > 0 && y3 > y2) {
      const tStar: number = middle - ((right - middle) * y2) / (y3 - y2);
      if (tStar > left && tStar < middle) {
        whole = Math.max(whole, tStar * h);
        lower = Math.max(lower, (tStar / middle) * y2);
      }
    } else if (y3 === 0) {
      const tStar: number = (1 + right) / 2;
      whole = Math.max(whole, tStar * h);
      upper = Math.max(upper, ((tStar - middle) / (1 - middle)) * h);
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
      if (tStar > left && tStar < middle) {
        whole = Math.max(whole, (1 - tStar) * h);
        lower = Math.max(lower, (1 - tStar / middle) * h);
      }
    } else if (y3 === 0 && y2 > 0 && y1 > y2) {
      const tStar: number = middle + ((middle - left) * y2) / (y1 - y2);
      if (tStar > middle && tStar < right) {
        whole = Math.max(whole, (1 - tStar) * h);
        upper = Math.max(upper, ((1 - tStar) / (1 - middle)) * y2);
      }
    } else if (y1 === 0) {
      const tStar: number = left / 2;
      whole = Math.max(whole, (1 - tStar) * h);
      lower = Math.max(lower, (1 - tStar / middle) * h);
    }
  }
  return {
    whole: (read) => Math.max(read, whole),
    lower: (read) => Math.max(read, lower),
    upper: (read) => Math.max(read, upper),
  };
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
