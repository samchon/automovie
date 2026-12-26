import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSpan,
  IAutoMovieStagedCurve,
  IAutoMovieTolerance,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { coordinateTolerance } from "./coordinateTolerance";
import { straysAcross } from "./straysAcross";

type IBend = IAutoMovieResolvedSpan.IBend;

/**
 * List the seconds at which the movement of some roots and coordinates bends, rising.
 *
 * They are read from the curves as they are laid, so it does not matter what has laid them. A curve
 * stands outside of its times, so it can also bend at its first and its last knot. A bend that one
 * cubic over all of the time could follow is left out, and so is the change of a root from one frame
 * to another, because its curves are not comparable there.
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
    if (unknowns.has(root)) {
      add(place, tolerance.distance, time);
      // A component of a quaternion changes by half of the turn, in radians.
      add(attitude, (tolerance.angle * Math.PI) / 360, time);
    }
    for (const [number, curve] of coordinates.entries())
      if (curve !== null && unknowns.has(root + 1 + number))
        add(curve, coordinateTolerance(staging.bodies[body]!.rig, number, tolerance), time);
  }
  return Array.from(found.values()).sort((a: IBend, b: IBend): number => a.second - b.second);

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
    const near: IAutoMovieMotionInterval = {
      start: Math.floor((start - times[0]!) / period) - 1,
      end: Math.ceil((end - times[0]!) / period) + 1,
    };
    bend(0, null, 0, 0, 0);
    for (let piece: number = 1; piece <= last; ++piece) bend(piece, piece - 1, piece, 0, passes - 1);
    // The first piece follows the last one of the pass before.
    bend(0, last, 0, 1, passes - 1);
    bend(last + 1, last, null, passes - 1, passes - 1);

    /** Note a knot between two pieces, or between a piece and rest, in each of some passes. */
    function bend(knot: number, before: number | null, after: number | null, first: number, final: number): void {
      const { rate, acceleration } = jumpBetween(curve!, before, after);
      const jump = { rate: rate / allowed, acceleration: acceleration / allowed };
      if (!straysAcross(jump, within.end - within.start)) return;
      for (let pass: number = Math.max(first, near.start); pass <= Math.min(final, near.end); ++pass) {
        const second: number = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, knot, pass);
        if (second <= start || second >= end) continue;
        const known: IBend | undefined = found.get(second);
        found.set(second, {
          second,
          rate: Math.max(jump.rate, known?.rate ?? 0),
          acceleration: Math.max(jump.acceleration, known?.acceleration ?? 0),
        });
      }
    }
  }
}

/** By how much the rate and the acceleration of a curve jump from the end of a piece to the begin of another one. `null` is rest. */
function jumpBetween(
  { times, coefficients, width }: IAutoMovieStagedCurve,
  before: number | null,
  after: number | null,
): Pick<IBend, "rate" | "acceleration"> {
  const { cubicAcceleration, cubicRate } = AutoMovieGeometryCubicPieceOperations;
  const span: number = before === null ? 0 : times[before + 1]! - times[before]!;
  let rate: number = 0;
  let acceleration: number = 0;
  for (let component: number = 0; component < width; ++component) {
    const read = (of: typeof cubicRate, piece: number | null, seconds: number): number =>
      piece === null ? 0 : of(coefficients, 4 * (width * piece + component), seconds);
    const faster: number = read(cubicRate, after, 0) - read(cubicRate, before, span);
    const harder: number = read(cubicAcceleration, after, 0) - read(cubicAcceleration, before, span);
    rate += faster * faster;
    acceleration += harder * harder;
  }
  return { rate: Math.sqrt(rate), acceleration: Math.sqrt(acceleration) };
}
