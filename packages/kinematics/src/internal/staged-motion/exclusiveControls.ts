import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentControlLimit,
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/**
 * Evaluate concurrency limits over played scalar controls without modifying any
 * motion.
 *
 * Returns immediately with zero reads when {@link props.limits} is empty. Each
 * distinct control member is read at most once across all limits. For cubic
 * scalar curves, active intervals are computed continuously across piece
 * interiors using exact range culling and cubic root bracketing rather than
 * discrete sample checks.
 */
export function exclusiveControls(
  props: exclusiveControls.IProps,
): exclusiveControls.IResult {
  const { limits, interval, read } = props;
  if (limits.length === 0) return { breaches: [], unresolved: [] };

  const cache = new Map<string, IAutoMovieStagedCurve | number | null | undefined>();
  const readOnce = (
    member: IAutoMovieEnvironmentControlLimit.IMember,
  ): IAutoMovieStagedCurve | number | null | undefined => {
    const key = memberKey(member);
    if (cache.has(key)) return cache.get(key);
    const value = read(member);
    cache.set(key, value);
    return value;
  };

  const breaches: exclusiveControls.IBreach[] = [];
  const unresolved: exclusiveControls.IUnresolved[] = [];

  for (const limit of limits) {
    const resolved: {
      readonly member: IAutoMovieEnvironmentControlLimit.IMember;
      readonly spans: readonly IAutoMovieMotionInterval[];
    }[] = [];

    for (const member of limit.members) {
      const source = readOnce(member);
      if (source === null || source === undefined) {
        unresolved.push({ limit, member });
        continue;
      }
      const [least, most] = member.active;
      const spans = activeIntervals(source, least, most, interval);
      if (spans.length > 0) resolved.push({ member, spans });
    }

    if (resolved.length <= limit.maxActive) continue;

    if (interval.start === interval.end) {
      const activeMembers = resolved.map((entry) => entry.member);
      if (activeMembers.length > limit.maxActive) {
        breaches.push({
          limit,
          interval: { start: interval.start, end: interval.end },
          activeMembers,
          maxActive: limit.maxActive,
        });
      }
      continue;
    }

    const events: {
      readonly time: number;
      readonly delta: 1 | -1;
      readonly slot: number;
    }[] = [];
    for (let slot = 0; slot < resolved.length; ++slot) {
      for (const span of resolved[slot]!.spans) {
        if (span.end <= span.start) continue;
        events.push({ time: span.start, delta: 1, slot });
        events.push({ time: span.end, delta: -1, slot });
      }
    }
    if (events.length === 0) continue;

    // Process closes (-1) before opens (+1) at equal timestamps so an exact
    // handoff [a, t] -> [t, b] does not invent a zero-duration breach.
    events.sort((a, b) => a.time - b.time || a.delta - b.delta || a.slot - b.slot);

    const active = new Uint8Array(resolved.length);
    let activeCount = 0;
    let cursor = 0;
    while (cursor < events.length) {
      const time = events[cursor]!.time;
      while (cursor < events.length && events[cursor]!.time === time) {
        const { delta, slot } = events[cursor]!;
        if (delta === 1 && active[slot] === 0) {
          active[slot] = 1;
          ++activeCount;
        } else if (delta === -1 && active[slot] === 1) {
          active[slot] = 0;
          --activeCount;
        }
        ++cursor;
      }
      if (cursor >= events.length) break;
      const nextTime = events[cursor]!.time;
      if (nextTime <= time || activeCount <= limit.maxActive) continue;

      const activeMembers: IAutoMovieEnvironmentControlLimit.IMember[] = [];
      for (let slot = 0; slot < resolved.length; ++slot)
        if (active[slot] === 1) activeMembers.push(resolved[slot]!.member);

      const prev = breaches.at(-1);
      if (
        prev !== undefined &&
        prev.limit === limit &&
        Math.abs(prev.interval.end - time) <= TIME_EPS &&
        sameMembers(prev.activeMembers, activeMembers)
      ) {
        breaches[breaches.length - 1] = {
          ...prev,
          interval: { start: prev.interval.start, end: nextTime },
        };
      } else {
        breaches.push({
          limit,
          interval: { start: time, end: nextTime },
          activeMembers,
          maxActive: limit.maxActive,
        });
      }
    }
  }

  return { breaches, unresolved };
}

export namespace exclusiveControls {
  /** Inputs for checking concurrency limits over a motion interval. */
  export interface IProps {
    /** Concurrency limits declared on the place or space. */
    readonly limits: readonly IAutoMovieEnvironmentControlLimit[];

    /** Inclusive query window in seconds. */
    readonly interval: IAutoMovieMotionInterval;

    /**
     * Read the played scalar curve or constant value of one limit member, or
     * return `null`/`undefined` when the member has no bound motion.
     */
    readonly read: (
      member: IAutoMovieEnvironmentControlLimit.IMember,
    ) => IAutoMovieStagedCurve | number | null | undefined;
  }

  /** One maximal interval where more than `maxActive` members are active. */
  export interface IBreach {
    readonly limit: IAutoMovieEnvironmentControlLimit;
    readonly interval: IAutoMovieMotionInterval;
    readonly activeMembers: readonly IAutoMovieEnvironmentControlLimit.IMember[];
    readonly maxActive: number;
  }

  /** Limit member whose motion could not be resolved by the caller. */
  export interface IUnresolved {
    readonly limit: IAutoMovieEnvironmentControlLimit;
    readonly member: IAutoMovieEnvironmentControlLimit.IMember;
  }

  /** Checked concurrency breaches and unresolved limit members. */
  export interface IResult {
    readonly breaches: readonly IBreach[];
    readonly unresolved: readonly IUnresolved[];
  }
}

const TIME_EPS: number = 1e-12;

function memberKey(member: IAutoMovieEnvironmentControlLimit.IMember): string {
  return `${member.thing.join("\0")}\x1f${member.control}`;
}

function sameMembers(
  a: readonly IAutoMovieEnvironmentControlLimit.IMember[],
  b: readonly IAutoMovieEnvironmentControlLimit.IMember[],
): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; ++i)
    if (a[i] !== b[i]) return false;
  return true;
}

/**
 * Exact merged intervals inside `window` where `source` lies in `[least, most]`
 * (inclusive).
 */
function activeIntervals(
  source: IAutoMovieStagedCurve | number,
  least: number,
  most: number,
  window: IAutoMovieMotionInterval,
): readonly IAutoMovieMotionInterval[] {
  if (!(least <= most) || window.end < window.start) return [];
  if (typeof source === "number") {
    return source >= least && source <= most
      ? [{ start: window.start, end: window.end }]
      : [];
  }

  if (window.start === window.end) {
    const val = new Float64Array(source.width);
    Cubic.readStagedCurve(source, window.start, "right", val);
    const v = val[0]!;
    return v >= least && v <= most
      ? [{ start: window.start, end: window.end }]
      : [];
  }

  const { times, coefficients, repeats } = source;
  const pieceCount = times.length - 1;
  const raw: IAutoMovieMotionInterval[] = [];

  if (pieceCount <= 0) {
    const val = new Float64Array(source.width);
    Cubic.readStagedCurve(source, window.start, "right", val);
    const v = val[0]!;
    return v >= least && v <= most
      ? [{ start: window.start, end: window.end }]
      : [];
  }

  const firstTime = times[0]!;
  const passSpan = times[pieceCount]! - firstTime;
  const passes = repeats?.count ?? 1;
  const lastTime = firstTime + passSpan * passes;

  // Constant hold before the curve begins.
  if (window.start < firstTime) {
    const headEnd = Math.min(window.end, firstTime);
    const v = coefficients[0]!;
    if (v >= least && v <= most) raw.push({ start: window.start, end: headEnd });
  }

  // Pieces inside the curve's active passes.
  if (passSpan > 0 && window.end > firstTime && window.start < lastTime) {
    const firstPass = Math.max(0, Math.floor((window.start - firstTime) / passSpan));
    const lastPass = Math.min(passes - 1, Math.floor((window.end - firstTime) / passSpan));
    for (let pass = firstPass; pass <= lastPass; ++pass) {
      const offset = pass * passSpan;
      for (let piece = 0; piece < pieceCount; ++piece) {
        const pStart = times[piece]! + offset;
        const pEnd = times[piece + 1]! + offset;
        if (pEnd <= window.start || pStart >= window.end) continue;
        const t0 = Math.max(pStart, window.start);
        const t1 = Math.min(pEnd, window.end);
        if (t1 <= t0) continue;

        const u0 = t0 - pStart;
        const u1 = t1 - pStart;
        const at = 4 * source.width * piece;
        const range = Cubic.cubicRange(coefficients, at, u0, u1);
        if (range.greatest < least || range.least > most) continue;
        if (range.least >= least && range.greatest <= most) {
          raw.push({ start: t0, end: t1 });
          continue;
        }

        const c0 = coefficients[at]!;
        const c1 = coefficients[at + 1]!;
        const c2 = coefficients[at + 2]!;
        const c3 = coefficients[at + 3]!;
        const cuts: number[] = [u0, u1];
        if (range.least < least && range.greatest >= least)
          collectCubicRoots(c0 - least, c1, c2, c3, u0, u1, cuts);
        if (range.least <= most && range.greatest > most)
          collectCubicRoots(c0 - most, c1, c2, c3, u0, u1, cuts);
        cuts.sort((a, b) => a - b);

        for (let k = 0; k + 1 < cuts.length; ++k) {
          const a = cuts[k]!;
          const b = cuts[k + 1]!;
          if (b - a <= TIME_EPS) continue;
          const mid = (a + b) / 2;
          const v = c0 + mid * (c1 + mid * (c2 + mid * c3));
          if (v >= least && v <= most)
            raw.push({ start: pStart + a, end: pStart + b });
        }
      }
    }
  }

  // Constant hold after the curve ends.
  if (window.end > lastTime) {
    const tailStart = Math.max(window.start, lastTime);
    const lastAt = 4 * source.width * (pieceCount - 1);
    const lastH = times[pieceCount]! - times[pieceCount - 1]!;
    const v = Cubic.cubicValue(coefficients, lastAt, lastH);
    if (v >= least && v <= most) raw.push({ start: tailStart, end: window.end });
  }

  if (raw.length <= 1) return raw;
  const merged: IAutoMovieMotionInterval[] = [raw[0]!];
  for (let i = 1; i < raw.length; ++i) {
    const cur = raw[i]!;
    const prev = merged[merged.length - 1]!;
    if (cur.start <= prev.end + TIME_EPS) {
      merged[merged.length - 1] = { start: prev.start, end: Math.max(prev.end, cur.end) };
    } else {
      merged.push(cur);
    }
  }
  return merged;
}

/**
 * Append every real root of `c0 + c1*u + c2*u^2 + c3*u^3 = 0` inside `(u0, u1)`
 * by splitting at exact derivative critical points and bisecting monotonic
 * brackets to near machine precision.
 */
function collectCubicRoots(
  c0: number,
  c1: number,
  c2: number,
  c3: number,
  u0: number,
  u1: number,
  out: number[],
): void {
  const f = (u: number): number => c0 + u * (c1 + u * (c2 + u * c3));
  const scale = Math.max(1, Math.abs(c0), Math.abs(c1), Math.abs(c2), Math.abs(c3));

  // Linear/quadratic fast paths.
  if (Math.abs(c3) <= 1e-15 * scale) {
    if (Math.abs(c2) <= 1e-15 * scale) {
      if (Math.abs(c1) > 1e-15 * scale) {
        const r = -c0 / c1;
        if (r > u0 + TIME_EPS && r < u1 - TIME_EPS) out.push(r);
      }
      return;
    }
    const disc = c1 * c1 - 4 * c2 * c0;
    if (disc < 0) return;
    const s = Math.sqrt(disc);
    for (const r of [(-c1 - s) / (2 * c2), (-c1 + s) / (2 * c2)])
      if (r > u0 + TIME_EPS && r < u1 - TIME_EPS) out.push(r);
    return;
  }

  // Monotonic brackets separated by roots of f'(u) = c1 + 2*c2*u + 3*c3*u^2 = 0.
  const pts: number[] = [u0, u1];
  const a = 3 * c3;
  const b = 2 * c2;
  const disc = b * b - 4 * a * c1;
  if (disc >= 0) {
    const s = Math.sqrt(disc);
    for (const r of [(-b - s) / (2 * a), (-b + s) / (2 * a)])
      if (r > u0 + TIME_EPS && r < u1 - TIME_EPS) pts.push(r);
  }
  pts.sort((x, y) => x - y);

  for (let i = 0; i + 1 < pts.length; ++i) {
    let lo = pts[i]!;
    let hi = pts[i + 1]!;
    let flo = f(lo);
    let fhi = f(hi);
    if (flo === 0) {
      if (lo > u0 + TIME_EPS && lo < u1 - TIME_EPS) out.push(lo);
      continue;
    }
    if (fhi === 0) {
      if (hi > u0 + TIME_EPS && hi < u1 - TIME_EPS) out.push(hi);
      continue;
    }
    if ((flo < 0 && fhi < 0) || (flo > 0 && fhi > 0)) continue;
    for (let iter = 0; iter < 60 && hi - lo > 1e-13 * (1 + Math.abs(lo) + Math.abs(hi)); ++iter) {
      const mid = (lo + hi) / 2;
      const fmid = f(mid);
      if (fmid === 0) {
        lo = mid;
        hi = mid;
        break;
      }
      if ((flo < 0 && fmid < 0) || (flo > 0 && fmid > 0)) {
        lo = mid;
        flo = fmid;
      } else {
        hi = mid;
        fhi = fmid;
      }
    }
    const root = (lo + hi) / 2;
    if (root > u0 + TIME_EPS && root < u1 - TIME_EPS) out.push(root);
  }
}
