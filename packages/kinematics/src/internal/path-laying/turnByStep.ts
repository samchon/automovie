import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieWorkObserver } from "@automovie/interface";

import { chainBounds } from "../path-playing/chainBounds";
import { trackPiece } from "../path-timing/trackPiece";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IWayPart } from "./IWayPart";
import { UNIT_CIRCLE } from "./UNIT_CIRCLE";
import { boundPolynomial } from "./boundPolynomial";
import { crossStates } from "./crossStates";
import { fitTurns } from "./fitTurns";
import { turnBetween } from "./turnBetween";

/**
 * Turn from one attitude to another about one axis by the eased step, at rest at both ends.
 *
 * The turn goes the shorter way round. With half a turn both are as long, and the one that
 * the four numbers state is taken. These numbers go along a great circle, so the derivatives of the
 * angle bound theirs.
 *
 * @param bends Shares at which the pieces of the eased step meet.
 * @param tolerance Greatest error of the attitude, degrees.
 * @param findings Gets a tolerance that needs too many knots.
 * @param work Observer of this turn alone.
 * @returns The four numbers over the parameter from `from` to `to`.
 */
export function turnByStep(
  begin: readonly number[],
  end: readonly number[],
  from: number,
  to: number,
  bends: readonly [number, number],
  tolerance: number,
  findings: StagedFinding[],
  work?: IAutoMovieWorkObserver,
): IWayPart {
  if (turnBetween(begin, end) === 0)
    return { times: [from, to], coefficients: begin.flatMap((
    value,
  ) => [value, 0, 0, 0]) };
  const cosine: number = begin.reduce(
    (sum, value, c) => sum + value * end[c]!,
    0,
  );
  const side: number = cosine < -EVEN ? -1 : 1;
  const aside: readonly number[] = end.map(
    (value, c) => side * value - side * cosine * begin[c]!,
  );
  const sine: number = Math.sqrt(
    aside.reduce((sum, value) => sum + value * value, 0),
  );
  const across: readonly number[] = aside.map((value) => value / sine);
  const whole: number = AutoMovieGeometryMath.atan2(sine, side * cosine);
  const step: IWayPart = crossStates(bends)(
    from,
    to,
    { value: [0], slope: [0], bend: [0] },
    { value: [whole], slope: [0], bend: [0] },
  );
  /** The cubic of the angle in radians on the piece that holds a parameter, and where it begins. */
  const angleAt = (at: number): readonly [cubic: readonly number[], begins: number] => {
    const piece: number = trackPiece(step.times, at);
    return [step.coefficients.slice(4 * piece, 4 * piece + 4), step.times[piece]!];
  };
  return fitTurns(
    {
      read: (at, toward) => {
        const [[a, b, c, d], begins] = angleAt(toward);
        const u: number = at - begins;
        const angle: number = a! + u * (b! + u * (c! + u * d!));
        const pace: number = b! + u * (2 * c! + 3 * u * d!);
        const [cos, sin]: readonly [number, number] = [
          AutoMovieGeometryMath.cos(angle),
          AutoMovieGeometryMath.sin(angle),
        ];
        return {
          value: begin.map((value, one) => cos * value + sin * across[one]!),
          rate: begin.map((value, one) => pace * (cos * across[one]! - sin * value)),
        };
      },
      bounds: (low, high) => {
        const [cubic, begins] = angleAt(low + (high - low) / 2);
        return chainBounds(
          UNIT_CIRCLE,
          boundPolynomial(cubic, low - begins, high - begins).sizes,
        );
      },
    },
    step.times,
    [true, true],
    begin,
    tolerance,
    findings,
    work,
  );
}

/** Cosine of half of a turn below which both ways round are as long. */
const EVEN = 1e-9;
