import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { listCurveKnots } from "./listCurveKnots";

/** Share of a second below which two knots are one. */
const ROUNDING: number = AutoMovieGeometryMath.pow(2, -48);

/**
 * List the seconds at which any curve that moves some bodies begins a new piece, with both
 * ends of the interval, rising.
 *
 * The curves of what holds them count too.
 *
 * @param more Further curves, such as those of what is applied.
 * @param others Further seconds.
 */
export function listMovementKnots(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  bodies: Int32Array,
  more: readonly IAutoMovieStagedCurve[],
  { start, end }: IAutoMovieMotionInterval,
  others: readonly number[] = [],
): readonly number[] {
  const asked: Set<number> = new Set(bodies);
  const curves: IAutoMovieStagedCurve[] = [...more];
  const seconds: number[] = [...others];
  // A set is read on while it grows, so every holder is reached.
  for (const body of asked)
    for (
      const { interval, holder, place, attitude, coordinates } of
      pieces.filter((
      one,
    ) => one.body === body)
    ) {
      seconds.push(interval.start, interval.end);
      curves.push(
        ...[place, attitude, ...coordinates].filter((curve) => curve !== null),
      );
      if (holder < 0) continue;
      for (const frame of staging.statements[holder]!.frames.slice(0, 2)) {
        let base: IAutoMovieResolvedFrame = frame;
        while (base.type === "derived" && base.of.length) base = base.of[0]!;
        if (base.type !== "derived" && base.body >= 0) asked.add(base.body);
      }
    }
  const near: number = ROUNDING * Math.max(1, Math.abs(start), Math.abs(end));
  const inside: readonly number[] = [...seconds, ...curves.flatMap(listCurveKnots)]
    .filter((second) => second > start + near && second < end - near)
    .sort((a, b) => a - b);
  return [
    start,
    ...inside.filter((second, index) => index === 0 || second - inside[index - 1]! > near),
    end,
  ];
}
