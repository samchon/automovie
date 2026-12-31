import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

/**
 * Return whether a staged body is provably stationary throughout `[start, end]`.
 *
 * Requires free placement with zero non-constant cubic coefficients on every touching root and
 * coordinate piece, and no overlapping loose simulation, parted links or opened locks.
 */
export function isBodyStillOn(
  motion: Pick<IAutoMovieStagedMotion, "curves">,
  body: Pick<
    IAutoMovieStagedBody,
    "placements" | "loose" | "parted" | "opened" | "coordinates"
  >,
  start: number,
  end: number,
): boolean {
  if (start > end || body.placements.length === 0) return false;
  for (let i: number = 0; i < body.loose.length; ++i) {
    const loose = body.loose[i]!;
    if (loose.interval.end >= start && loose.interval.start <= end)
      return false;
  }
  if (body.parted !== undefined) {
    for (let i: number = 0; i < body.parted.length; ++i) {
      const interval: IAutoMovieMotionInterval = body.parted[i]!.interval;
      if (interval.end >= start && interval.start <= end) return false;
    }
  }
  if (body.opened !== undefined) {
    for (let i: number = 0; i < body.opened.length; ++i) {
      const s: number = body.opened[i]!.second;
      if (s >= start && s <= end) return false;
    }
  }
  let first = 0;
  let after = body.placements.length;
  while (first < after) {
    const middle = Math.floor((first + after) / 2);
    if (body.placements[middle]!.interval.end < start) first = middle + 1;
    else after = middle;
  }
  let covered = start;
  let priorPlace: IAutoMovieStagedCurve | undefined;
  let priorAttitude: IAutoMovieStagedCurve | undefined;
  let scratch: Float64Array | undefined;
  for (let i = first; i < body.placements.length; ++i) {
    const placement = body.placements[i]!;
    const interval = placement.interval;
    if (interval.start > end) break;
    if (interval.start > covered || placement.type !== "free") return false;
    covered = interval.end;
    const placeCurve: IAutoMovieStagedCurve | undefined =
      motion.curves[placement.place];
    const attitudeCurve: IAutoMovieStagedCurve | undefined =
      motion.curves[placement.attitude];
    if (
      placeCurve === undefined ||
      attitudeCurve === undefined ||
      !isCurveStillOn(placeCurve, Math.max(start, interval.start), Math.min(end, interval.end)) ||
      !isCurveStillOn(attitudeCurve, Math.max(start, interval.start), Math.min(end, interval.end))
    )
      return false;
    if (priorPlace && priorAttitude) {
      // Two sides, each with at most four quaternion components.
      scratch ??= new Float64Array(8);
      if (!sameAt(priorPlace, placeCurve, interval.start, scratch) ||
          !sameAt(priorAttitude, attitudeCurve, interval.start, scratch)) return false;
    }
    priorPlace = placeCurve;
    priorAttitude = attitudeCurve;
  }
  if (!priorPlace || covered < end) return false;
  for (let i: number = 0; i < body.coordinates.length; ++i) {
    const curveIndex: number = body.coordinates[i]!;
    if (curveIndex < 0) continue;
    const curve: IAutoMovieStagedCurve | undefined = motion.curves[curveIndex];
    if (curve === undefined || !isCurveStillOn(curve, start, end)) return false;
  }
  return true;
}

/** Opposite quaternion signs still describe the same rotation. */
function sameAt(left: IAutoMovieStagedCurve, right: IAutoMovieStagedCurve, second: number, scratch: Float64Array): boolean {
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(left, second, "left", scratch);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(right, second, "right", scratch, null, 4);
  let same = true;
  let opposite = left.width === 4;
  for (let i = 0; i < left.width; ++i) {
    if (scratch[i] !== scratch[i + 4]) same = false;
    if (scratch[i] !== -scratch[i + 4]!) opposite = false;
  }
  return same || opposite;
}

/** Zero slopes alone do not exclude a jump between two pieces or at the held end. */
function isCurveStillOn(
  curve: IAutoMovieStagedCurve,
  start: number,
  end: number,
): boolean {
  const { times, coefficients, width, repeats } = curve;
  const pieces: number = times.length - 1;
  if (pieces <= 0) return true;
  const passes = repeats?.count ?? 1;
  const last = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, pieces, passes - 1);
  if (end < times[0]! || start > last) return true;
  // Compare shifted knots in motion seconds on both sides. Subtracting
  // the pass duration can round an endpoint past a moving neighbour.
  const first = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, start, "left", passes);
  const final = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, end, "right", passes);
  const across = first.pass !== final.pass;
  if (across && repeats?.rise.some((rise) => rise !== 0)) return false;
  const firstPiece = across ? 0 : first.piece;
  const lastPiece = across ? pieces - 1 : final.piece;
  for (let piece: number = firstPiece; piece <= lastPiece; ++piece) {
    for (let c: number = 0; c < width; ++c) {
      const base: number = 4 * (width * piece + c);
      if (
        coefficients[base] !== coefficients[4 * (width * firstPiece + c)] ||
        (curve.terminal && end >= last && curve.terminal[c] !== coefficients[base]) ||
        coefficients[base + 1] !== 0 ||
        coefficients[base + 2] !== 0 ||
        coefficients[base + 3] !== 0
      )
        return false;
    }
  }
  return true;
}
