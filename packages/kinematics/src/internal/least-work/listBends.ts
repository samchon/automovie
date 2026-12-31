import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSpan,
  IAutoMovieStagedCurve,
  IAutoMovieTolerance,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { carriedReaches } from "../rig-asking/carriedReaches";
import { coordinateTolerance } from "./coordinateTolerance";
import { straysAcross } from "./straysAcross";

/**
 * List the seconds at which the movement of some roots and coordinates bends, rising.
 *
 * They are read from the curves as they are laid, so it does not matter what has laid them. A curve
 * stands outside of its times, so it can also bend at its first and its last knot. A bend that one
 * cubic over all of the time could follow is left out, and so is the change of a root from one frame
 * to another, because its curves are not comparable there.
 *
 * A turn is followed when both the angle and what the turning link carries stay within the tolerance. A
 * hand on a long arm is off by its tolerance long before the angle of the shoulder is.
 *
 * @param roots Number of the root of each body.
 * @param unknowns Numbers of the roots and coordinates.
 * @param within The time. Its ends are no bends.
 */
export function listBends(
  { staging, pieces }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "pieces">,
  roots: Int32Array,
  unknowns: ReadonlySet<number>,
  within: IAutoMovieMotionInterval,
): readonly IBend[] {
  const tolerance: IAutoMovieTolerance = staging.staging.tolerance;
  const found: Map<number, IBend> = new Map();
  for (const { body, interval, place, attitude, coordinates } of pieces) {
    const time: IAutoMovieMotionInterval = {
      start: Math.max(within.start, interval.start),
      end: Math.min(within.end, interval.end),
    };
    if (time.start >= time.end) continue;
    const root: number = roots[body]!;
    const { rig } = staging.bodies[body]!;
    let reaches: Float64Array | undefined;
    /** Degrees by which a link may turn otherwise, so that nothing that it carries is farther off than a place may be. */
    const turnOf = (link: number): number => {
      const reach: number = (reaches ??= carriedReaches(rig))[link]!;
      return Math.min(
        tolerance.angle,
        reach > 0
          ? AutoMovieGeometryMath.degrees(tolerance.distance / reach)
          : Infinity,
      );
    };
    if (unknowns.has(root)) {
      add(place, tolerance.distance, time);
      // A component of a quaternion changes by half of the turn, in radians.
      if (attitude !== null) add(attitude, (turnOf(0) * Math.PI) / 360, time);
    }
    for (const [number, curve] of coordinates.entries())
      if (curve !== null && unknowns.has(root + 1 + number)) {
        const { link, unit } = rig.coordinates[number]!;
        const own: number = coordinateTolerance(rig, number, tolerance);
        add(
          curve,
          link >= 0 && unit === "deg" ? Math.min(own, turnOf(link)) : own,
          time,
        );
      }
  }
  return Array.from(found.values()).sort(
    (a: IBend, b: IBend): number => a.second - b.second,
  );

  function add(
    curve: IAutoMovieStagedCurve | null,
    allowed: number,
    { start, end }: IAutoMovieMotionInterval,
  ): void {
    if (curve === null || allowed <= 0) return;
    const { times, repeats } = curve;
    const last: number = times.length - 2;
    const passes: number = repeats?.count ?? 1;
    const period: number = times[last + 1]! - times[0]!;
    if (passes === 1) {
      if (times[0]! > start && times[0]! < end) bend(0, null, 0, 0, 0);
      // Binary-search interior knots strictly inside (start, end).
      let lo: number = 1;
      let hi: number = last + 1;
      while (lo < hi) {
        const mid: number = (lo + hi) >>> 1;
        if (times[mid]! <= start) lo = mid + 1;
        else hi = mid;
      }
      for (let piece: number = lo; piece <= last && times[piece]! < end; ++piece)
        bend(piece, piece - 1, piece, 0, 0);
      if (times[last + 1]! > start && times[last + 1]! < end)
        bend(last + 1, last, null, 0, 0);
      return;
    }
    let firstPass: number = Math.max(0, Math.floor((start - times[0]!) / period) - 1);
    let lastPass: number = Math.min(passes - 1, Math.ceil((end - times[0]!) / period) + 1);
    while (
      firstPass <= lastPass &&
      AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, last + 1, firstPass) <= start
    )
      ++firstPass;
    while (
      lastPass >= firstPass &&
      AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, 0, lastPass) >= end
    )
      --lastPass;
    const near: IAutoMovieMotionInterval = { start: firstPass, end: lastPass };
    if (firstPass > lastPass) return;
    if (firstPass === 0) bend(0, null, 0, 0, 0);
    // For a window spanning at most two passes, binary-search actual `curveKnotSecond`
    // values on each pass instead of scanning every interior knot of the period (#8091).
    if (lastPass - firstPass <= 1) {
      const seenKnots: Set<number> = new Set();
      for (let pass: number = firstPass; pass <= lastPass; ++pass) {
        let lo: number = 1;
        let hi: number = last + 1;
        while (lo < hi) {
          const mid: number = (lo + hi) >>> 1;
          const sec: number = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(
            times,
            mid,
            pass,
          );
          if (sec <= start) lo = mid + 1;
          else hi = mid;
        }
        for (let piece: number = lo; piece <= last; ++piece) {
          const sec: number = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(
            times,
            piece,
            pass,
          );
          if (sec >= end) break;
          if (!seenKnots.has(piece)) {
            seenKnots.add(piece);
            bend(piece, piece - 1, piece, firstPass, lastPass);
          }
        }
      }
    } else {
      for (let piece: number = 1; piece <= last; ++piece)
        bend(piece, piece - 1, piece, firstPass, lastPass);
    }
    // The first piece follows the last one of the pass before.
    if (lastPass >= 1) bend(0, last, 0, Math.max(1, firstPass), lastPass);
    if (lastPass === passes - 1) bend(last + 1, last, null, passes - 1, passes - 1);

    /** Note a knot between two pieces, or between a piece and rest, in each of some passes. */
    function bend(
      knot: number,
      before: number | null,
      after: number | null,
      first: number,
      final: number,
    ): void {
      const fromPass: number = passes === 1 ? first : Math.max(first, near.start);
      const toPass: number = passes === 1 ? final : Math.min(final, near.end);
      if (fromPass > toPass) return;
      if (passes > 1) {
        let anyInWindow: boolean = false;
        for (let pass: number = fromPass; pass <= toPass; ++pass) {
          const second: number = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(
            times,
            knot,
            pass,
          );
          if (second > start && second < end) {
            anyInWindow = true;
            break;
          }
        }
        if (!anyInWindow) return;
      }
      const { rate, acceleration, jerk } = jumpBetween(curve!, before, after);
      const jump = {
        rate: rate / allowed,
        acceleration: acceleration / allowed,
        jerk: jerk / allowed,
      };
      if (!straysAcross(jump, within.end - within.start)) return;
      for (let pass: number = fromPass; pass <= toPass; ++pass) {
        const second: number =
          pass === 0
            ? times[knot]!
            : AutoMovieGeometryCubicPieceOperations.curveKnotSecond(
                times,
                knot,
                pass,
              );
        if (second <= start || second >= end) continue;
        const known: IBend | undefined = found.get(second);
        const third = Math.max(jump.jerk, known?.jerk ?? 0);
        found.set(second, {
          second,
          rate: Math.max(jump.rate, known?.rate ?? 0),
          acceleration: Math.max(jump.acceleration, known?.acceleration ?? 0),
          ...(third > 0 && { jerk: third }),
        });
      }
    }
  }
}

type IBend = IAutoMovieResolvedSpan.IBend;

/** Jumps of the first three derivatives across a knot. A missing piece is at rest. */
function jumpBetween(
  { times, coefficients, width }: IAutoMovieStagedCurve,
  before: number | null,
  after: number | null,
): Required<Omit<IBend, "second">> {
  const { cubicAcceleration, cubicRate } = AutoMovieGeometryCubicPieceOperations;
  const span: number = before === null
    ? 0
    : times[before + 1]! - times[before]!;
  let rate: number = 0;
  let acceleration: number = 0;
  let jerk = 0;
  for (let component: number = 0; component < width; ++component) {
    const read = (
      of: typeof cubicRate,
      piece: number | null,
      seconds: number,
    ): number =>
      piece === null
        ? 0
        : of(coefficients, 4 * (width * piece + component), seconds);
    const faster: number = read(cubicRate, after, 0) -
      read(cubicRate, before, span);
    const harder: number = read(cubicAcceleration, after, 0) -
      read(cubicAcceleration, before, span);
    const left = before === null ? 0 : coefficients[4 * (width * before + component) + 3]!;
    const right = after === null ? 0 : coefficients[4 * (width * after + component) + 3]!;
    jerk += (right - left) * (right - left);
    rate += faster * faster;
    acceleration += harder * harder;
  }
  return { rate: Math.sqrt(rate), acceleration: Math.sqrt(acceleration), jerk: 6 * Math.sqrt(jerk) };
}
