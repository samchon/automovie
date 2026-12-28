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
  if (body.placements.length === 0) return false;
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
  for (let i: number = 0; i < body.placements.length; ++i) {
    const placement = body.placements[i]!;
    if (placement.interval.end < start || placement.interval.start > end)
      continue;
    if (placement.type !== "free") return false;
    const placeCurve: IAutoMovieStagedCurve | undefined =
      motion.curves[placement.place];
    const attitudeCurve: IAutoMovieStagedCurve | undefined =
      motion.curves[placement.attitude];
    if (
      placeCurve === undefined ||
      attitudeCurve === undefined ||
      !isCurveStillOn(placeCurve, start, end) ||
      !isCurveStillOn(attitudeCurve, start, end)
    )
      return false;
  }
  for (let i: number = 0; i < body.coordinates.length; ++i) {
    const curveIndex: number = body.coordinates[i]!;
    if (curveIndex < 0) continue;
    const curve: IAutoMovieStagedCurve | undefined = motion.curves[curveIndex];
    if (curve === undefined || !isCurveStillOn(curve, start, end)) return false;
  }
  return true;
}

/** True when every cubic piece of `curve` touching `[start, end]` has zero derivative. */
function isCurveStillOn(
  curve: IAutoMovieStagedCurve,
  start: number,
  end: number,
): boolean {
  const { times, coefficients, width, repeats } = curve;
  const pieces: number = times.length - 1;
  if (pieces <= 0) return true;
  let firstPiece: number = 0;
  let lastPiece: number = pieces - 1;
  if (repeats === undefined) {
    if (end < times[0]! || start > times[pieces]!) return true;
    firstPiece = findCurvePiece(times, start);
    if (firstPiece > 0 && times[firstPiece] === start) --firstPiece;
    lastPiece = findCurvePiece(times, end);
  }
  for (let piece: number = firstPiece; piece <= lastPiece; ++piece) {
    for (let c: number = 0; c < width; ++c) {
      const base: number = 4 * (width * piece + c);
      if (
        coefficients[base + 1] !== 0 ||
        coefficients[base + 2] !== 0 ||
        coefficients[base + 3] !== 0
      )
        return false;
    }
  }
  return true;
}

function findCurvePiece(times: Float64Array, second: number): number {
  const pieces: number = times.length - 1;
  if (second <= times[0]!) return 0;
  if (second >= times[pieces]!) return pieces - 1;
  let lo: number = 0;
  let hi: number = pieces;
  while (hi - lo > 1) {
    const mid: number = (lo + hi) >> 1;
    if (times[mid]! <= second) lo = mid;
    else hi = mid;
  }
  return lo;
}
