import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import type { Bounds } from "../path-playing/Bounds";
import { chainBounds } from "../path-playing/chainBounds";
import { trackPiece } from "../path-timing/trackPiece";
import type { ICurveState } from "./ICurveState";
import type { IExactCurve } from "./IExactCurve";
import type { ILine } from "./ILine";
import type { IRouteSpot } from "./IRouteSpot";
import { UNIT_CIRCLE } from "./UNIT_CIRCLE";
import { boundPolynomial } from "./boundPolynomial";
import { sumCubic } from "./sumCubic";
import { sumHeading } from "./sumHeading";

/**
 * The places of a walk over its share of a whole route, also between the spots that it has.
 *
 * The unit heading turns with the integral of the bend, so the derivatives of the bend and of the
 * slope bound those of the place.
 *
 * @param spots What `walkLines` answered for the same bends and slopes.
 * @param shares The parameter of each spot.
 * @param whole Metres of the whole route over the ground.
 */
export function walkCurve(
  spots: readonly IRouteSpot[],
  shares: readonly number[],
  bends: readonly ILine[],
  slopes: readonly ILine[],
  whole: number,
): IExactCurve {
  const { cubicValue, restartCubicPiece } = AutoMovieGeometryCubicPieceOperations;
  const metresAt = (share: number): number => share * whole - spots[0]!.ground;
  const bordersOf = (lines: readonly ILine[]): readonly number[] => [
    ...lines.map(({ from }) => from),
    lines.at(-1)!.to,
  ];
  const [bendBorders, slopeBorders]: readonly (readonly number[])[] = [
    bordersOf(bends),
    bordersOf(slopes),
  ];
  const linesAt = (metres: number): readonly [bend: ILine, slope: ILine] => [
    bends[trackPiece(bendBorders!, metres)]!,
    slopes[trackPiece(slopeBorders!, metres)]!,
  ];
  const read = (at: number, toward: number): ICurveState => {
    const piece: number = trackPiece(shares, toward);
    const [bend, slope]: readonly [ILine, ILine] = linesAt(metresAt(toward));
    const near: IRouteSpot = spots[piece]!;
    const begins: number = near.ground - spots[0]!.ground;
    const isEnd: boolean = at === shares[piece + 1];
    const metres: number = isEnd
      ? spots[piece + 1]!.ground - spots[0]!.ground
      : at === shares[piece]
        ? begins
        : metresAt(at);
    const { x, y, z, angle } = isEnd
      ? spots[piece + 1]!
      : metres === begins
        ? near
        : walk(near, begins, metres - begins, bend, slope);
    return {
      value: [x, y, z],
      rate: [
        AutoMovieGeometryMath.sin(angle),
        cubicValue(slope.coefficients, 0, metres - slope.from),
        AutoMovieGeometryMath.cos(angle),
      ].map((one) => one * whole),
    };
  };
  return {
    read,
    bounds: (from, to) => {
      const middle: number = from + (to - from) / 2;
      const [low, high]: readonly [number, number] = [metresAt(from), metresAt(to)];
      const [bend, slope]: readonly [ILine, ILine] = linesAt(metresAt(middle));
      const width: number = high - low;
      const [k0, k1, k2]: Bounds = boundPolynomial([...bend.coefficients], low - bend.from, high - bend.from).sizes;
      const [m0, m1, m2, m3]: Bounds = boundPolynomial([...slope.coefficients], low - slope.from, high - slope.from).sizes;
      const [level, turning, second, third]: Bounds = chainBounds(
        UNIT_CIRCLE,
        [0, width * k0, width * k1, width * k2, 0],
      );
      const size = (across: number, up: number): number => width * Math.sqrt(across * across + up * up);
      const [x, y, z]: readonly number[] = read(from, middle).value;
      const first: number = size(level, m0);
      return [
        Math.sqrt(x! * x! + y! * y! + z! * z!) + first,
        first,
        size(turning, m1),
        size(second, m2),
        size(third, m3),
      ];
    },
  };

  /** The place some metres ahead of a spot on the same stretch. */
  function walk(
    near: IRouteSpot,
    begins: number,
    ahead: number,
    bend: ILine,
    slope: ILine,
  ): Pick<IRouteSpot, "x" | "y" | "z" | "angle"> {
    const [bending, rising]: readonly [Float64Array, Float64Array] = [new Float64Array(4), new Float64Array(4)];
    restartCubicPiece(bending, 0, bend.coefficients, 0, begins - bend.from);
    restartCubicPiece(rising, 0, slope.coefficients, 0, begins - slope.from);
    const [x, z]: readonly [number, number] = sumHeading(near.angle, bending, 0, ahead);
    return {
      x: near.x + x,
      y: near.y + sumCubic(rising, ahead),
      z: near.z + z,
      angle: near.angle + sumCubic(bending, ahead),
    };
  }
}
