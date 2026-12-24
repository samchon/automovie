import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * Let what a curve moves come to rest behind a second, from the value and the rate that it has there.
 *
 * It brakes evenly, as sharply as its rig allows, or else as sharply as it has changed its rate at
 * most until then. So what has set off gently does not stop dead. It rests no later than at the
 * second at which something else begins, and within the room that is left to it.
 *
 * @param props.curve The curve up to the second.
 * @param props.from The value at which it goes on. Absent, its own one.
 * @param props.until The second by which it rests at the latest.
 * @param props.soon The second by which it rests when it has never changed its rate and no limit is known.
 * @param props.sharpest The greatest change of its rate in a second, or `null` when none is known.
 * @param props.range The least and the greatest value of a scalar curve. Absent, none.
 * @returns The way until it rests, or `null` when it rests already or has no room to brake.
 */
export function brakeCurve(props: {
  readonly curve: IAutoMovieStagedCurve;
  readonly second: number;
  readonly from?: Float64Array;
  readonly until: number;
  readonly soon: number;
  readonly sharpest: number | null;
  readonly range?: readonly [least: number, most: number];
}): IAutoMovieStagedCurve | null {
  const { curve, second, until, range } = props;
  const { kind, width } = curve;
  const [values, rates]: readonly [Float64Array, Float64Array] = [
    new Float64Array(width),
    new Float64Array(width),
  ];
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(
    curve,
    second,
    "left",
    values,
    rates,
    0,
  );
  const from: Float64Array = props.from ?? values;
  const speed: number = lengthOf(rates);
  if (speed === 0) return null;
  const sharpest: number = props.sharpest ?? sharpestUntil(curve, second);
  // Of an even braking the way is half of what the rate would lead it in that time.
  const room: number = range === undefined
    ? Infinity
    : (2 * Math.max(0, rates[0]! > 0 ? range[1] - from[0]! : from[0]! - range[0])) / speed;
  const lasting: number = Math.min(
    until - second,
    room,
    sharpest > 0 ? speed / sharpest : props.soon - second,
  );
  if (!(second + lasting > second)) return null;
  const coefficients: Float64Array = new Float64Array(4 * width);
  for (let c: number = 0; c < width; ++c)
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 4 * c, lasting, from[c]!, rates[c]!, from[c]! + (rates[c]! * lasting) / 2, 0);
  return {
    kind,
    width,
    times: Float64Array.of(second, second + lasting),
    coefficients,
  };
}

/** The greatest change of rate that a curve has had before a second. Within a piece it changes evenly. */
function sharpestUntil(
  { times, width, coefficients }: IAutoMovieStagedCurve,
  second: number,
): number {
  let most: number = 0;
  for (
    let piece: number = 0;
    piece < times.length - 1 && times[piece]! < second;
    ++piece
  )
    for (const u of [0, Math.min(times[piece + 1]!, second) - times[piece]!])
      most = Math.max(
        most,
        lengthOf(
          Float64Array.from({ length: width }, (_, c) => {
            const at: number = 4 * (width * piece + c);
            return 2 * coefficients[at + 2]! + 6 * coefficients[at + 3]! * u;
          }),
        ),
      );
  return most;
}

function lengthOf(numbers: Float64Array): number {
  return Math.sqrt(numbers.reduce((sum, one) => sum + one * one, 0));
}
