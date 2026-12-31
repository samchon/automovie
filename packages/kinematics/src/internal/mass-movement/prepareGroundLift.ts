import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieStagedCurve } from "@automovie/interface";

import { equalCurves } from "../staged-motion/equalCurves";
import type { IContactMotion } from "./IContactMotion";
import type { ILevelFrame } from "./ILevelFrame";
import type { IMassStretch } from "./IMassStretch";
import type { IMovingContact } from "./IMovingContact";
import { listCurveKnots } from "./listCurveKnots";

/**
 * A common vertical translation leaves the pressure polygon fixed in level axes.
 * Project its cubics once and keep their exact cuts. Independent, rotating or
 * sliding supports still require the general contact solve.
 */
export function prepareGroundLift(
  { begin, end, source: { contacts } }: IMassStretch,
  frame: ILevelFrame,
) {
  const place: IAutoMovieStagedCurve | null | undefined = contacts[0]?.moves?.place;
  if (!place || place.repeats || place.terminal) return null;
  for (const contact of contacts) {
    const { moves, patches, slides, passes }: IMovingContact = contact;
    if (patches || slides?.length || passes || !moves?.place || moves.attitude ||
        (moves as IContactMotion).transport ||
        !equalCurves(place, moves.place)) return null;
  }
  const { times, coefficients } = place;
  const vertical = new Float64Array(4 * (times.length - 1));
  let highest = -Infinity;
  let covered = false;
  for (let piece = 0; piece < times.length - 1; ++piece) {
    const left = times[piece]!;
    const right = times[piece + 1]!;
    for (let power = 0; power < 4; ++power) {
      const at = 12 * piece + power;
      const { x, y, z } = frame.enter({
        x: coefficients[at]!, y: coefficients[at + 4]!, z: coefficients[at + 8]!,
      });
      if (x !== 0 || z !== 0) return null;
      vertical[4 * piece + power] = y;
    }
    if (right <= begin || left >= end) continue;
    const range = AutoMovieGeometryCubicPieceOperations.cubicRange(
      vertical, 4 * piece, Math.max(begin, left) - left, Math.min(end, right) - left,
    );
    covered = true;
    highest = Math.max(highest, range.greatest);
  }
  // Guard overflowed vertical projection before exposing the lift reader.
  if (covered && Math.abs(highest) < Infinity)
    return {
      place,
      highest,
      knots: listCurveKnots(place, begin, end),
      read: (second: number, side: AutoMovieCompilerSide): number => {
        const { piece, seconds } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, second, side, 1);
        return AutoMovieGeometryCubicPieceOperations.cubicValue(vertical, 4 * piece, seconds);
      },
    };
  return null;
}
