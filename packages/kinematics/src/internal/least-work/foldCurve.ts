import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IReplay } from "../span-recalling/IReplay";
import { sameInput } from "../span-recalling/sameInput";

/** Two numbers of a piece are one when they differ by less than this share of its greatest size. */
const CLOSENESS: number = AutoMovieGeometryMath.pow(2, -40);

/**
 * Take away the knots at which nothing changes, or give the value of a curve that never
 * moves.
 *
 * Two pieces are one when value, rate, second and third derivative agree at the knot
 * between them within the rounding of a sum. Every piece is compared with the first one
 * that it continues, so no error adds up. A stand at either end goes too, because a curve
 * keeps the value of its end anyway. A curve with nothing to take away is answered as it came.
 */
export function foldCurve(
  curve: IAutoMovieStagedCurve,
  replay?: IReplay,
): IAutoMovieStagedCurve | Float64Array {
  const previous: IReplay.IFold | undefined = replay?.before?.folds[replay.now.folds.length];
  if (previous && sameInput(curve, previous.curve)) {
    const result = previous.result === previous.curve ? curve : previous.result;
    replay!.now.folds.push({ curve, from: previous.from, result });
    return result;
  }
  const from: Int32Array | undefined = replay &&
    new Int32Array(curve.times.length - 1);
  const result: IAutoMovieStagedCurve | Float64Array = fold(
    curve,
    previous,
    from,
  );
  if (replay && from) replay.now.folds.push({ curve, from, result });
  return result;
}

function fold(
  curve: IAutoMovieStagedCurve,
  previous: IReplay.IFold | undefined,
  from: Int32Array | undefined,
): IAutoMovieStagedCurve | Float64Array {
  const { width, times, coefficients } = curve;
  const stride: number = 4 * width;
  const last: number = times.length - 1;
  // Numbers of the pieces that begin something new.
  const kept: number[] = [0];
  const moved: Float64Array = new Float64Array(4);
  const old: IAutoMovieStagedCurve | undefined = previous?.curve;
  let earlier: number = 1;
  const matches = (now: number, was: number): boolean => {
    if (!Object.is(times[now], old!.times[was])) return false;
    for (let c: number = 0; c < stride; ++c)
      if (
        !Object.is(coefficients[stride * now + c], old!.coefficients[stride * was + c])
      )
        return false;
    return true;
  };
  for (let piece: number = 1; piece < last; ++piece) {
    const first: number = kept[kept.length - 1]!;
    let joined: boolean | undefined;
    if (old && previous && old.width === width && old.kind === curve.kind) {
      while (
        earlier < previous.from.length &&
        old.times[earlier]! < times[piece]!
      )
        ++earlier;
      // Insertion or removal can move a comparison without changing either operand.
      if (earlier < previous.from.length && Object.is(times[piece + 1], old.times[earlier + 1]) &&
        matches(piece, earlier) && matches(first, previous.from[earlier - 1]!))
        joined = previous.from[earlier] !== earlier;
    }
    if (!(joined ?? continues(curve, first, piece, moved))) kept.push(piece);
    if (from) from[piece] = kept[kept.length - 1]!;
  }

  // A short piece can have measurable rates even when its travel rounds to zero.
  const stands = (piece: number): boolean => {
    for (let at: number = stride * piece; at < stride * (piece + 1); at += 4)
      if (
        coefficients[at + 1] !== 0 ||
        coefficients[at + 2] !== 0 ||
        coefficients[at + 3] !== 0
      )
        return false;
    return true;
  };
  const endOf = (index: number): number => (index + 1 < kept.length
    ? times[kept[index + 1]!]!
    : times[last]!);
  const meets = (index: number): boolean => {
    // Outside the shortened curve a reader holds the evaluated endpoint.
    // It must be the exact rest value, even at a joint stop.
    const [piece, next]: readonly [number, number] = [
      kept[index]!,
      kept[index + 1]!,
    ];
    const seconds: number = times[next]! - times[piece]!;
    for (let c: number = 0; c < stride; c += 4) {
      const end: number = AutoMovieGeometryCubicPieceOperations.cubicValue(
        coefficients,
        stride * piece + c,
        seconds,
      );
      if (end !== coefficients[stride * next + c]) return false;
    }
    return true;
  };

  let begin: number = 0;
  let end: number = kept.length - 1;
  while (begin < end && stands(kept[begin]!) && meets(begin)) ++begin;
  while (end > begin && stands(kept[end]!) && meets(end - 1)) --end;
  const count: number = end - begin + 1;
  if (count === 1 && stands(kept[begin]!))
    return Float64Array.from({ length: width }, (
      _: unknown,
      c: number,
    ): number => coefficients[stride * kept[begin]! + 4 * c]!);
  if (count === last && curve.repeats === undefined) return curve;
  const seconds: Float64Array = new Float64Array(count + 1);
  const numbers: Float64Array = new Float64Array(stride * count);
  for (let index: number = 0; index < count; ++index) {
    const piece: number = kept[begin + index]!;
    seconds[index] = times[piece]!;
    for (let at: number = 0; at < stride; ++at)
      numbers[stride * index + at] = coefficients[stride * piece + at]!;
  }
  seconds[count] = endOf(end);
  return { kind: curve.kind, width, times: seconds, coefficients: numbers };
}

/** The greatest of what the orders add at the end of a piece, which are all lengths of one kind. */
function pieceSize(
  coefficients: Float64Array,
  at: number,
  seconds: number,
): number {
  return Math.max(
    Math.abs(coefficients[at]!),
    Math.abs(coefficients[at + 1]! * seconds),
    Math.abs(coefficients[at + 2]! * seconds * seconds),
    Math.abs(coefficients[at + 3]! * seconds * seconds * seconds),
  );
}

/** @param moved Room for the numbers of one component, written over each time. */
function continues(
  { width, times, coefficients }: IAutoMovieStagedCurve,
  from: number,
  piece: number,
  moved: Float64Array,
): boolean {
  const stride: number = 4 * width;
  const before: number = times[piece]! - times[from]!;
  const seconds: number = times[piece + 1]! - times[piece]!;
  for (let c: number = 0; c < stride; c += 4) {
    AutoMovieGeometryCubicPieceOperations.restartCubicPiece(
      moved,
      0,
      coefficients,
      stride * from + c,
      before,
    );
    const at: number = stride * piece + c;
    // A constant following another constant can otherwise disappear before
    // the endpoint comparison, or change the value of an interior hold.
    if (
      coefficients[at + 1] === 0 && coefficients[at + 2] === 0 && coefficients[at + 3] === 0 &&
      coefficients[at] !== moved[0]
    )
      return false;
    const most: number = CLOSENESS * pieceSize(coefficients, at, seconds);
    if (
      Math.abs(coefficients[at]! - moved[0]!) > most ||
      Math.abs(coefficients[at + 1]! * seconds - moved[1]! * seconds) > most ||
      Math.abs(coefficients[at + 2]! * seconds * seconds - moved[2]! * seconds * seconds) > most ||
      Math.abs(coefficients[at + 3]! * seconds * seconds * seconds - moved[3]! * seconds * seconds * seconds) > most
    )
      return false;
    // Compare the rate polynomial on its own scale. Neither a distant origin nor
    // a larger motion on another axis can make this component's rate negligible.
    const speed: number = coefficients[at + 1]!;
    const linear: number = coefficients[at + 2]! * seconds * 2;
    const square: number = coefficients[at + 3]! * seconds * seconds * 3;
    const allowance: number = CLOSENESS *
      Math.max(Math.abs(speed), Math.abs(linear), Math.abs(square));
    if (
      Math.abs(speed - moved[1]!) > allowance ||
      Math.abs(linear - moved[2]! * seconds * 2) > allowance ||
      Math.abs(square - moved[3]! * seconds * seconds * 3) > allowance
    )
      return false;
    // The acceleration and jerk at the join are observed independently.
    // Their common factors of two and six cancel before any multiplication.
    for (let order: number = 2; order <= 3; ++order) {
      const value: number = coefficients[at + order]!;
      if (Math.abs(value - moved[order]!) > CLOSENESS * Math.abs(value))
        return false;
    }
  }
  return true;
}
