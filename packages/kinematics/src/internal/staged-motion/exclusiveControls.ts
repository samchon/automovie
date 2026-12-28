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
 * scalar curves, active sets are computed continuously across piece interiors
 * (including `repeats.rise`, `terminal`, exact right-sided cut/endpoint values
 * matching `readStagedCurve`, and isolated tangent or boundary touch instants).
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
      readonly set: IActiveSet;
    }[] = [];

    for (const member of limit.members) {
      const source = readOnce(member);
      if (source === null || source === undefined) {
        unresolved.push({ limit, member });
        continue;
      }
      const [least, most] = member.active;
      const set = activeSet(source, least, most, interval);
      if (set.opens.length > 0 || set.points.length > 0)
        resolved.push({ member, set });
    }

    if (resolved.length <= limit.maxActive) continue;

    // Collect every distinct boundary / instant timestamp across all resolved members.
    const rawTimes: number[] = [];
    for (const { set } of resolved) {
      for (const span of set.opens) rawTimes.push(span.start, span.end);
      for (const point of set.points) rawTimes.push(point);
    }
    rawTimes.sort((a, b) => a - b);
    const grid: number[] = [];
    for (const t of rawTimes) {
      if (grid.length === 0 || t - grid[grid.length - 1]! > TIME_EPS)
        grid.push(t);
    }
    if (grid.length === 0) continue;

    // Map each member's opens and points onto canonical grid indices.
    const indexOf = (t: number): number => {
      let lo = 0;
      let hi = grid.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (grid[mid]! < t - TIME_EPS) lo = mid + 1;
        else hi = mid;
      }
      if (lo > 0 && Math.abs(grid[lo - 1]! - t) < Math.abs(grid[lo]! - t))
        return lo - 1;
      return lo;
    };

    const opensAt: { readonly slot: number; readonly delta: 1 | -1 }[][] =
      Array.from({ length: grid.length }, () => []);
    const pointsAt: number[][] = Array.from({ length: grid.length }, () => []);

    for (let slot = 0; slot < resolved.length; ++slot) {
      const { opens, points } = resolved[slot]!.set;
      for (const span of opens) {
        const a = indexOf(span.start);
        const b = indexOf(span.end);
        if (b <= a) continue;
        opensAt[a]!.push({ slot, delta: 1 });
        opensAt[b]!.push({ slot, delta: -1 });
      }
      let lastIdx = -1;
      for (const pt of points) {
        const idx = indexOf(pt);
        if (idx === lastIdx) continue;
        lastIdx = idx;
        pointsAt[idx]!.push(slot);
      }
    }

    const openState = new Uint8Array(resolved.length);
    const pointMask = new Uint8Array(resolved.length);
    const closingMask = new Uint8Array(resolved.length);
    let openCount = 0;
    let connected = false;

    const emit = (
      start: number,
      end: number,
      activeMembers: readonly IAutoMovieEnvironmentControlLimit.IMember[],
    ): void => {
      const prev = breaches.at(-1);
      if (
        connected &&
        prev !== undefined &&
        prev.limit === limit &&
        Math.abs(prev.interval.end - start) <= TIME_EPS &&
        sameMembers(prev.activeMembers, activeMembers)
      ) {
        breaches[breaches.length - 1] = {
          ...prev,
          interval: { start: prev.interval.start, end },
        };
      } else {
        breaches.push({
          limit,
          interval: { start, end },
          activeMembers,
          maxActive: limit.maxActive,
        });
      }
      connected = true;
    };

    for (let g = 0; g < grid.length; ++g) {
      const time = grid[g]!;
      const evs = opensAt[g]!;
      const pts = pointsAt[g]!;

      for (const ev of evs) if (ev.delta === -1) closingMask[ev.slot] = 1;
      for (const slot of pts) pointMask[slot] = 1;

      // Exact instant `time`: a member is active iff it stays open across `time`
      // (open before and not closing here) OR `time` is in its explicit points.
      const pointMembers: IAutoMovieEnvironmentControlLimit.IMember[] = [];
      for (let slot = 0; slot < resolved.length; ++slot) {
        if ((openState[slot] === 1 && closingMask[slot] === 0) || pointMask[slot] === 1)
          pointMembers.push(resolved[slot]!.member);
      }
      if (pointMembers.length > limit.maxActive) emit(time, time, pointMembers);
      else connected = false;

      // Clear per-grid scratch masks and apply open-interval transitions.
      for (const ev of evs) if (ev.delta === -1) closingMask[ev.slot] = 0;
      for (const slot of pts) pointMask[slot] = 0;

      for (const ev of evs) {
        if (ev.delta === -1 && openState[ev.slot] === 1) {
          openState[ev.slot] = 0;
          --openCount;
        }
      }
      for (const ev of evs) {
        if (ev.delta === 1 && openState[ev.slot] === 0) {
          openState[ev.slot] = 1;
          ++openCount;
        }
      }

      if (g + 1 < grid.length) {
        const nextTime = grid[g + 1]!;
        if (openCount > limit.maxActive) {
          const openMembers: IAutoMovieEnvironmentControlLimit.IMember[] = [];
          for (let slot = 0; slot < resolved.length; ++slot)
            if (openState[slot] === 1) openMembers.push(resolved[slot]!.member);
          emit(time, nextTime, openMembers);
        } else {
          connected = false;
        }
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

interface IActiveSet {
  /** Open intervals `(start, end)` where the value lies in `[least, most]`. */
  readonly opens: readonly IAutoMovieMotionInterval[];

  /** Sorted exact instants inside the window where the value lies in `[least, most]`. */
  readonly points: readonly number[];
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
 * Exact open intervals and boundary/touch instants inside `window` where
 * `source` lies in `[least, most]` (inclusive), matching `Cubic.readStagedCurve`
 * (right-sided at cuts and final endpoint, including `repeats.rise` and `terminal`).
 */
function activeSet(
  source: IAutoMovieStagedCurve | number,
  least: number,
  most: number,
  window: IAutoMovieMotionInterval,
): IActiveSet {
  if (!(least <= most) || window.end < window.start)
    return { opens: [], points: [] };

  if (typeof source === "number") {
    if (source >= least && source <= most) {
      return window.start === window.end
        ? { opens: [], points: [window.start] }
        : { opens: [{ start: window.start, end: window.end }], points: [window.start, window.end] };
    }
    return { opens: [], points: [] };
  }

  const scratch = new Float64Array(source.width);
  const readExact = (second: number): number => {
    Cubic.readStagedCurve(source, second, "right", scratch);
    return scratch[0]!;
  };

  if (window.start === window.end) {
    const v = readExact(window.start);
    return v >= least && v <= most
      ? { opens: [], points: [window.start] }
      : { opens: [], points: [] };
  }

  const { times, coefficients, repeats, terminal } = source;
  const pieceCount = times.length - 1;
  if (pieceCount <= 0) {
    const v = readExact(window.start);
    return v >= least && v <= most
      ? { opens: [{ start: window.start, end: window.end }], points: [window.start, window.end] }
      : { opens: [], points: [] };
  }

  const opens: IAutoMovieMotionInterval[] = [];
  const points: number[] = [];
  const checkPoint = (second: number): void => {
    if (second < window.start - TIME_EPS || second > window.end + TIME_EPS) return;
    const clamped = Math.min(window.end, Math.max(window.start, second));
    const v = readExact(clamped);
    if (v >= least && v <= most) points.push(clamped);
  };

  const firstTime = times[0]!;
  const passSpan = times[pieceCount]! - firstTime;
  const passes = repeats !== undefined ? repeats.count : 1;
  const rise0 = repeats?.rise !== undefined ? repeats.rise[0]! : 0;
  const lastTime = firstTime + passSpan * passes;

  checkPoint(window.start);
  checkPoint(window.end);

  // Constant hold strictly before the curve begins (pass = 0, no terminal).
  if (window.start < firstTime) {
    const headEnd = Math.min(window.end, firstTime);
    const v = coefficients[0]!;
    if (v >= least && v <= most && headEnd > window.start)
      opens.push({ start: window.start, end: headEnd });
    if (firstTime <= window.end) checkPoint(firstTime);
  }

  // Pieces inside the curve's active passes.
  if (passSpan > 0 && window.end > firstTime && window.start < lastTime) {
    const firstPass = Math.max(0, Math.floor((window.start - firstTime) / passSpan));
    const lastPass = Math.min(passes - 1, Math.floor((window.end - firstTime) / passSpan));
    for (let pass = firstPass; pass <= lastPass; ++pass) {
      const offset = pass * passSpan;
      const shift = pass * rise0;
      const low = least - shift;
      const high = most - shift;
      for (let piece = 0; piece < pieceCount; ++piece) {
        const pStart = times[piece]! + offset;
        const pEnd = times[piece + 1]! + offset;
        if (pEnd <= window.start || pStart >= window.end) continue;
        const t0 = Math.max(pStart, window.start);
        const t1 = Math.min(pEnd, window.end);
        if (t1 <= t0) continue;

        if (pStart >= window.start && pStart <= window.end) checkPoint(pStart);
        if (pEnd >= window.start && pEnd <= window.end) checkPoint(pEnd);

        const u0 = t0 - pStart;
        const u1 = t1 - pStart;
        const at = 4 * source.width * piece;
        const range = Cubic.cubicRange(coefficients, at, u0, u1);
        if (range.greatest < low || range.least > high) continue;
        if (range.least >= low && range.greatest <= high) {
          opens.push({ start: t0, end: t1 });
          continue;
        }

        const c0 = coefficients[at]!;
        const c1 = coefficients[at + 1]!;
        const c2 = coefficients[at + 2]!;
        const c3 = coefficients[at + 3]!;
        const cuts: number[] = [u0, u1];
        const boundaryRoots: number[] = [];
        if (range.least <= low && range.greatest >= low)
          collectCubicRoots(c0 - low, c1, c2, c3, u0, u1, boundaryRoots);
        if (range.least <= high && range.greatest >= high)
          collectCubicRoots(c0 - high, c1, c2, c3, u0, u1, boundaryRoots);

        // Include interior roots (exact crossings) and interior critical points
        // (isolated tangent touches like 1 - (t - 0.5)^2 hitting [1, 1]).
        for (const r of boundaryRoots) {
          cuts.push(r);
          points.push(pStart + r);
        }
        const crits: number[] = [];
        collectCriticalPoints(c1, c2, c3, u0, u1, crits);
        for (const u of crits) {
          const val = c0 + u * (c1 + u * (c2 + u * c3)) + shift;
          if (val >= least && val <= most) {
            cuts.push(u);
            points.push(pStart + u);
          }
        }
        cuts.sort((a, b) => a - b);

        for (let k = 0; k + 1 < cuts.length; ++k) {
          const a = cuts[k]!;
          const b = cuts[k + 1]!;
          if (b - a <= TIME_EPS) continue;
          const mid = (a + b) / 2;
          const v = c0 + mid * (c1 + mid * (c2 + mid * c3));
          if (v >= low && v <= high)
            opens.push({ start: pStart + a, end: pStart + b });
        }
      }
    }
  }

  // Constant hold strictly after the final pass (applies `terminal` if present + `(passes - 1) * rise0`).
  if (lastTime >= window.start && lastTime <= window.end) checkPoint(lastTime);
  if (window.end > lastTime) {
    const tailStart = Math.max(window.start, lastTime);
    const lastAt = 4 * source.width * (pieceCount - 1);
    const lastH = times[pieceCount]! - times[pieceCount - 1]!;
    const baseTail = terminal !== undefined
      ? terminal[0]!
      : Cubic.cubicValue(coefficients, lastAt, lastH);
    const v = baseTail + (passes - 1) * rise0;
    if (v >= least && v <= most && window.end > tailStart)
      opens.push({ start: tailStart, end: window.end });
  }

  points.sort((a, b) => a - b);
  const uniquePoints: number[] = [];
  for (const pt of points) {
    if (uniquePoints.length === 0 || pt - uniquePoints[uniquePoints.length - 1]! > TIME_EPS)
      uniquePoints.push(pt);
  }
  return { opens, points: uniquePoints };
}

/** Append every real critical point of `f'(u) = c1 + 2*c2*u + 3*c3*u^2 = 0` inside `(u0, u1)`. */
function collectCriticalPoints(
  c1: number,
  c2: number,
  c3: number,
  u0: number,
  u1: number,
  out: number[],
): void {
  const scale = Math.max(1, Math.abs(c1), Math.abs(c2), Math.abs(c3));
  if (Math.abs(c3) <= 1e-15 * scale) {
    if (Math.abs(c2) > 1e-15 * scale) {
      const r = -c1 / (2 * c2);
      if (r > u0 + TIME_EPS && r < u1 - TIME_EPS) out.push(r);
    }
    return;
  }
  const a = 3 * c3;
  const b = 2 * c2;
  const disc = b * b - 4 * a * c1;
  if (disc < 0) return;
  const s = Math.sqrt(disc);
  for (const r of [(-b - s) / (2 * a), (-b + s) / (2 * a)])
    if (r > u0 + TIME_EPS && r < u1 - TIME_EPS) out.push(r);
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

  const pts: number[] = [u0, u1];
  collectCriticalPoints(c1, c2, c3, u0, u1, pts);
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
