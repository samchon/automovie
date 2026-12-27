import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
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
 * samples in request order to preserve the spec and interval order.
 */
export function bakeImplicitInBetweensBatch(
  specs: readonly IImplicitInBetweenSpec[],
  evaluateWave: (
    requests: readonly IImplicitInBetweenWaveRequest[],
  ) => readonly { vertices: Int32Array; shifts: Float64Array }[],
): IImplicitInBetweenSample[][] {
  if (specs.length === 0) return [];
  for (const spec of specs)
    // Opposite endpoints can overflow the angle span.
    if (spec.from >= spec.to || spec.to - spec.from === Infinity)
      throw new Error("In-betweens need an increasing angle range.");

  const initRequests: IImplicitInBetweenWaveRequest[] = [];
  const initOffsets: Int32Array = new Int32Array(specs.length);
  for (let s: number = 0; s < specs.length; ++s) {
    const spec: IImplicitInBetweenSpec = specs[s]!;
    initOffsets[s] = initRequests.length;
    initRequests.push(
      { specIndex: s, angle: spec.from },
      { specIndex: s, angle: spec.to },
    );
    if (spec.limit > 2) {
      const mid: number = (spec.from + spec.to) / 2;
      initRequests.push(
        { specIndex: s, angle: mid },
        { specIndex: s, angle: (spec.from + mid) / 2 },
        { specIndex: s, angle: (mid + spec.to) / 2 },
      );
    }
  }

  const initRaw: readonly { vertices: Int32Array; shifts: Float64Array }[] =
    evaluateWave(initRequests);
  const kept: IImplicitInBetweenSample[][] = new Array<
    IImplicitInBetweenSample[]
  >(specs.length);
  const pending: IInterval[][] = new Array<IInterval[]>(specs.length);
  const done: Uint8Array = new Uint8Array(specs.length);

  for (let s: number = 0; s < specs.length; ++s) {
    const spec: IImplicitInBetweenSpec = specs[s]!;
    const offset: number = initOffsets[s]!;
    const first: IImplicitInBetweenSample = toSample(
      initRequests[offset]!.angle,
      initRaw[offset]!,
    );
    const last: IImplicitInBetweenSample = toSample(
      initRequests[offset + 1]!.angle,
      initRaw[offset + 1]!,
    );
    kept[s] = [first, last];
    if (spec.limit > 2) {
      const middle: IImplicitInBetweenSample = toSample(
        initRequests[offset + 2]!.angle,
        initRaw[offset + 2]!,
      );
      const left: IImplicitInBetweenSample = toSample(
        initRequests[offset + 3]!.angle,
        initRaw[offset + 3]!,
      );
      const right: IImplicitInBetweenSample = toSample(
        initRequests[offset + 4]!.angle,
        initRaw[offset + 4]!,
      );
      pending[s] = [buildInterval(first, middle, last, left, right)];
    } else {
      pending[s] = [];
      done[s] = 1;
    }
  }

  for (;;) {
    const splits: {
      specIndex: number;
      interval: IInterval;
      requestOffset: number;
    }[] = [];
    const waveRequests: IImplicitInBetweenWaveRequest[] = [];
    for (let s: number = 0; s < specs.length; ++s) {
      if (done[s]) continue;
      const spec: IImplicitInBetweenSpec = specs[s]!;
      const list: IInterval[] = pending[s]!;
      let worst: number = 0;
      for (let i: number = 1; i < list.length; ++i)
        if (list[i]!.error > list[worst]!.error) worst = i;
      const interval: IInterval | undefined = list[worst];
      if (
        interval === undefined ||
        interval.error <= spec.tolerance ||
        kept[s]!.length >= spec.limit
      ) {
        done[s] = 1;
        continue;
      }
      list.splice(worst, 1);
      kept[s]!.push(interval.middle);
      if (kept[s]!.length < spec.limit) {
        const requestOffset: number = waveRequests.length;
        waveRequests.push(
          {
            specIndex: s,
            angle: (interval.low.angle + interval.left.angle) / 2,
          },
          {
            specIndex: s,
            angle: (interval.left.angle + interval.middle.angle) / 2,
          },
          {
            specIndex: s,
            angle: (interval.middle.angle + interval.right.angle) / 2,
          },
          {
            specIndex: s,
            angle: (interval.right.angle + interval.high.angle) / 2,
          },
        );
        splits.push({ specIndex: s, interval, requestOffset });
      } else {
        done[s] = 1;
      }
    }
    if (splits.length === 0) break;
    const waveRaw: readonly { vertices: Int32Array; shifts: Float64Array }[] =
      evaluateWave(waveRequests);
    for (const split of splits) {
      const o: number = split.requestOffset;
      const iv: IInterval = split.interval;
      const ll: IImplicitInBetweenSample = toSample(
        waveRequests[o]!.angle,
        waveRaw[o]!,
      );
      const lr: IImplicitInBetweenSample = toSample(
        waveRequests[o + 1]!.angle,
        waveRaw[o + 1]!,
      );
      const rl: IImplicitInBetweenSample = toSample(
        waveRequests[o + 2]!.angle,
        waveRaw[o + 2]!,
      );
      const rr: IImplicitInBetweenSample = toSample(
        waveRequests[o + 3]!.angle,
        waveRaw[o + 3]!,
      );
      pending[split.specIndex]!.push(
        buildInterval(iv.low, iv.left, iv.middle, ll, lr),
        buildInterval(iv.middle, iv.right, iv.high, rl, rr),
      );
    }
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
  return { angle, vertices: raw.vertices, shifts: raw.shifts };
}

function buildInterval(
  low: IImplicitInBetweenSample,
  middle: IImplicitInBetweenSample,
  high: IImplicitInBetweenSample,
  left: IImplicitInBetweenSample,
  right: IImplicitInBetweenSample,
): IInterval {
  return {
    low,
    middle,
    high,
    left,
    right,
    error: Math.max(
      deviation(low, high, 0.25, left),
      deviation(low, high, 0.5, middle),
      deviation(low, high, 0.75, right),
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
      const tStar: number = 0.75 - (0.25 * y3) / (h - y3);
      if (tStar > 0.5 && tStar < 0.75) worst = Math.max(worst, tStar * h);
    } else if (y1 === 0 && y2 > 0 && y3 > y2) {
      const tStar: number = 0.5 - (0.25 * y2) / (y3 - y2);
      if (tStar > 0.25 && tStar < 0.5) worst = Math.max(worst, tStar * h);
    } else if (y3 === 0) {
      worst = Math.max(worst, 0.875 * h);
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
      const tStar: number = 0.25 + (0.25 * y1) / (h - y1);
      if (tStar > 0.25 && tStar < 0.5) worst = Math.max(worst, (1 - tStar) * h);
    } else if (y3 === 0 && y2 > 0 && y1 > y2) {
      const tStar: number = 0.5 + (0.25 * y2) / (y1 - y2);
      if (tStar > 0.5 && tStar < 0.75) worst = Math.max(worst, (1 - tStar) * h);
    } else if (y1 === 0) {
      worst = Math.max(worst, 0.875 * h);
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
