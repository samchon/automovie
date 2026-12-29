import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieStagedCurve,
  IAutoMovieStagedEvent,
  IAutoMovieStagingDemand,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import type { ITimed } from "../leg-solving/ITimed";

/**
 * Trim prefix pieces, curve segments, and events strictly before a single sided
 * point demand so writing emits only the active segment covering `(second, side)`
 * without re-shifting any polynomial coefficients.
 */
export function trimPrefixForPoint(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  loose: readonly AutoMovieKinematicsMotionWriting.ILoose[],
  events: readonly IAutoMovieStagedEvent[],
  opened: readonly AutoMovieKinematicsMotionWriting.IOpened[],
  starts: readonly AutoMovieKinematicsMotionWriting.IStart[],
  ties: AutoMovieKinematicsMotionWriting.IProps["ties"],
  point: IAutoMovieStagingDemand.IPoint,
  end: number,
): {
  readonly schedule: IAutoMovieResolvedSchedule;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly events: readonly IAutoMovieStagedEvent[];
  readonly starts: readonly AutoMovieKinematicsMotionWriting.IStart[];
} | null {
  const { schedule, staging } = timed;
  const first: number = schedule.seconds[0]!;
  if (
    !(end > first) ||
    opened.length > 0 ||
    ties !== undefined ||
    loose.some(({ parts }) => parts.length > 0) ||
    pieces.some(({ parted }) => parted !== undefined && parted.length > 0)
  )
    return null;
  const target: number = Math.min(Math.max(point.second, first), end);
  if (target <= first) return null;
  const side: AutoMovieCompilerSide =
    target >= end ? "left" : (point.side ?? "right");
  const seam: number =
    side === "right"
      ? target
      : Math.max(first, target - staging.staging.tolerance.time);
  if (!(seam > first && seam < end)) return null;
  if (side === "left" && !(seam < target)) return null;

  const kept: IAutoMovieResolvedPieces[] = [];
  for (const piece of pieces) {
    if (piece.interval.end <= seam) continue;
    if (piece.interval.start >= seam) {
      kept.push(piece);
      continue;
    }
    kept.push({
      ...piece,
      interval: { start: seam, end: piece.interval.end },
      place: piece.place && startCurve(piece.place, seam),
      attitude: piece.attitude && startCurve(piece.attitude, seam),
      coordinates: piece.coordinates.map((curve) => curve && startCurve(curve, seam)),
    });
  }
  const seconds: Float64Array = schedule.seconds.slice();
  seconds[0] = seam;
  return {
    schedule: { ...schedule, seconds },
    pieces: kept,
    events: events.filter(({ second }) => second >= seam && second <= end),
    starts: starts.filter(
      ({ body }) => schedule.seconds[staging.bodies[body]!.from]! >= seam,
    ),
  };
}

/** Drop curve pieces that end at or before `start`, keeping the active piece intact. */
function startCurve(
  curve: IAutoMovieStagedCurve,
  start: number,
): IAutoMovieStagedCurve {
  const { kind, width, times, coefficients, repeats, terminal } = curve;
  const pieces: number = times.length - 1;
  if (repeats || pieces <= 1 || times[1]! > start) return curve;
  let drop: number = 0;
  while (drop + 1 < pieces && times[drop + 1]! <= start) ++drop;
  if (drop === 0) return curve;
  return {
    kind,
    width,
    times: times.slice(drop),
    coefficients: coefficients.slice(4 * width * drop),
    ...(terminal === undefined ? {} : { terminal }),
  };
}
