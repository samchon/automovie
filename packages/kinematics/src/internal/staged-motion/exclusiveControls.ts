import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath } from "@automovie/geometry";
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

    const played: {
      readonly member: IAutoMovieEnvironmentControlLimit.IMember;
      readonly source: IAutoMovieStagedCurve | number;
    }[] = [];
    for (const member of limit.members) {
      const source = readOnce(member);
      if (source === null || source === undefined) unresolved.push({ limit, member });
      else played.push({ member, source });
    }
    const near: number = instantWidth(interval, played.map(({ source }) => source));
    for (const { member, source } of played) {
      const [least, most] = member.active;
      const set = activeSet(source, least, most, interval, near);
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
      if (grid.length === 0 || t - grid[grid.length - 1]! > near)
        grid.push(t);
    }
    if (grid.length === 0) continue;

    // Map each member's opens and points onto canonical grid indices.
    const indexOf = (t: number): number => {
      let lo = 0;
      let hi = grid.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (grid[mid]! < t - near) lo = mid + 1;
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

    const active = new Set<number>();
    // The set follows event order. Sort only members needed by a witness.
    const witness = (): IAutoMovieEnvironmentControlLimit.IMember[] =>
      [...active].sort((a, b) => a - b).map((slot) => resolved[slot]!.member);
    const transient: number[] = [];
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
        Math.abs(prev.interval.end - start) <= near &&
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

      // Remove the open intervals ending here. Only explicit points and
      // intervals spanning the instant count before the new intervals start.
      for (const { slot, delta } of evs) if (delta < 0) active.delete(slot);
      for (const slot of pts) {
        if (active.has(slot)) continue;
        active.add(slot);
        transient.push(slot);
      }
      if (active.size > limit.maxActive) emit(time, time, witness());
      else connected = false;

      for (const slot of transient) active.delete(slot);
      transient.length = 0;
      for (const { slot, delta } of evs) if (delta > 0) active.add(slot);

      if (g + 1 < grid.length) {
        if (active.size > limit.maxActive) emit(time, grid[g + 1]!, witness());
        else connected = false;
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

/**
 * How far two readings of one instant can lie apart in seconds by the writing of its number.
 *
 * With `s` for the greatest second of the window and the longest piece together, a piece that is read begins and ends
 * within `s`. The begin of a pass, the shift by it and the sum of both lose three units of roundoff of `s`. A root is
 * found to two units of a share, and its share of the scaled piece is exact. Laying it behind the begin of the piece
 * loses one more. So one reading is off by six units and two by twelve. Eight times the step of 1 are sixteen.
 */
function instantWidth(
  { start, end }: IAutoMovieMotionInterval,
  sources: readonly (IAutoMovieStagedCurve | number)[],
): number {
  let longest: number = 0;
  for (const source of sources) {
    if (typeof source === "number") continue;
    const { times } = source;
    for (let piece: number = 0; piece < times.length - 1; ++piece)
      longest = Math.max(longest, times[piece + 1]! - times[piece]!);
  }
  return 8 * Number.EPSILON * (Math.max(Math.abs(start), Math.abs(end)) + longest);
}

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
  near: number,
): IActiveSet {
  if (least > most || window.end < window.start)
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
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(source, second, "right", scratch);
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
    if (second < window.start - near || second > window.end + near) return;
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
    // Passes that do not rise ask the same cubics for the same levels.
    const alike: Map<number, readonly number[]> | null =
      rise0 === 0 && lastPass > firstPass ? new Map() : null;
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
        const range = AutoMovieGeometryCubicPieceOperations.cubicRange(coefficients, at, u0, u1);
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
        // A level that is only touched, like 1 by 1 - (t - 0.5)^2, is active for that instant alone.
        const duration = times[piece + 1]! - times[piece]!;
        for (const [side, level] of (low === high ? [low] : [low, high]).entries()) {
          if (range.least > level || range.greatest < level) continue;
          const key = 2 * piece + side;
          let roots = alike?.get(key);
          if (roots === undefined) {
            roots = levelSeconds(coefficients, at, level, duration);
            alike?.set(key, roots);
          }
          for (const u of roots) {
            if (u <= u0 + near || u >= u1 - near) continue;
            cuts.push(u);
            points.push(pStart + u);
          }
        }
        cuts.sort((a, b) => a - b);

        for (let k = 0; k + 1 < cuts.length; ++k) {
          const a = cuts[k]!;
          const b = cuts[k + 1]!;
          if (b - a <= near) continue;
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
      : AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, lastAt, lastH);
    const v = baseTail + (passes - 1) * rise0;
    if (v >= least && v <= most && window.end > tailStart)
      opens.push({ start: tailStart, end: window.end });
  }

  points.sort((a, b) => a - b);
  const uniquePoints: number[] = [];
  for (const pt of points) {
    if (uniquePoints.length === 0 || pt - uniquePoints[uniquePoints.length - 1]! > near)
      uniquePoints.push(pt);
  }
  return { opens, points: uniquePoints };
}

/**
 * Seconds from the begin of a piece at which its cubic crosses or touches a level. Some can lie behind its end.
 *
 * The cubic is asked over the least power of two that holds the piece, taken as a unit interval. Every power weighs
 * what it adds there, and scaling by a power of two rounds nothing. Only the level is taken from the first
 * coefficient with a rounding, so each root is that of a level at most half a step of that difference away.
 */
function levelSeconds(
  coefficients: Float64Array,
  at: number,
  level: number,
  duration: number,
): readonly number[] {
  let span: number = AutoMovieGeometryMath.pow(2, Math.ceil(Math.log2(duration)));
  // The logarithm can round down to a power below the duration.
  if (span < duration) span *= 2;
  return AutoMovieGeometryMath.polynomialUnitRoots([
    coefficients[at]! - level,
    coefficients[at + 1]! * span,
    coefficients[at + 2]! * span * span,
    coefficients[at + 3]! * span * span * span,
  ]).map((share) => share * span);
}
