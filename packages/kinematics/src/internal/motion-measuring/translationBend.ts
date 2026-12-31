import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrame,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { momentWithin } from "../staged-motion/momentWithin";
import type { ITrack } from "./ITrack";

interface ITranslation {
  readonly place: IAutoMovieStagedCurve | null;
  readonly rotation: IAutoMovieQuaternion;
}

/**
 * Differentiate the two root translations in the fixed axes of the observer.
 * A site offset under a constant rotation contributes no acceleration.
 * The ordinary frame reader still decides whether each frame exists.
 */
export function translationBend(
  motion: IAutoMovieStagedMotion,
  from: IAutoMovieResolvedFrame,
  to: IAutoMovieResolvedFrame,
  interval: IAutoMovieMotionInterval,
): ReturnType<NonNullable<ITrack["directBend"]>> {
  const root = (frame: IAutoMovieResolvedFrame): ITranslation | null => {
    if (frame.type !== "fixed") return null;
    if (frame.body < 0) return { place: null, rotation: frame.transform.rotation };
    const body = motion.bodies[frame.body]!;
    if (frame.link !== 0 || body.placements.length !== 1 || body.parted?.some(({ link }) => link === 0))
      return null;
    const one = body.placements[0]!;
    if (one.type === "held" || one.interval.start > interval.start || one.interval.end < interval.end)
      return null;
    const place = motion.curves[one.place]!;
    const turn = motion.curves[one.attitude]!;
    if (place.terminal || turn.terminal || turn.repeats || turn.times.length !== 2) return null;
    const row = turn.coefficients;
    for (let i = 0; i < row.length; ++i) if (i % 4 !== 0 && row[i] !== 0) return null;
    const rotation = AutoMovieGeometryQuaternion.normalize({
      x: row[0]!, y: row[4]!, z: row[8]!, w: row[12]!,
    });
    return { place, rotation: AutoMovieGeometryQuaternion.multiply(rotation, frame.transform.rotation) };
  };
  const a = root(from);
  if (!a) return null;
  const b = root(to);
  if (!b) return null;
  const back = AutoMovieGeometryQuaternion.inverse(a.rotation);
  return (asked, facing) => {
    const { second, side } = momentWithin(motion.interval, asked, facing);
    const delta = AutoMovieGeometryVector3.subtract(
      acceleration(b.place, second, side),
      acceleration(a.place, second, side),
    );
    const { x, y, z } = AutoMovieGeometryQuaternion.rotateVector(back, delta);
    return { place: Float64Array.of(x, y, z), axes: new Float64Array(9) };
  };
}

function acceleration(
  curve: IAutoMovieStagedCurve | null,
  second: number,
  side: AutoMovieCompilerSide,
): IAutoMovieVector3 {
  if (!curve) return { x: 0, y: 0, z: 0 };
  const spot = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
    curve.times, second, side, curve.repeats?.count ?? 1,
  );
  if (spot.outside) return { x: 0, y: 0, z: 0 };
  const row = curve.coefficients;
  const value = (axis: number): number => {
    const at = 4 * (curve.width * spot.piece + axis);
    return 2 * row[at + 2]! + 6 * row[at + 3]! * spot.seconds;
  };
  return { x: value(0), y: value(1), z: value(2) };
}
