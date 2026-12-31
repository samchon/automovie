import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagedCurve,
  IAutoMovieStagingAdditionDecay,
} from "@automovie/interface";

import { MOST_PIECES } from "../path-playing/MOST_PIECES";
import type { Swing } from "./Swing";
import { constantPieces } from "./constantPieces";
import { prepareSwing } from "./prepareSwing";
import { scalarPieces } from "./scalarPieces";
import { spanPieces } from "./spanPieces";

/**
 * Write a swing that dies away as pieces that miss it by no more than a tolerance.
 *
 * `e = √(v² + ω² x²)` never grows, whatever the damping is. So from a second on the swing stays
 * within `e / ω`, and its fourth derivative, which is `4ζ(1 - 2ζ²) ω³ v - (4ζ² - 1) ω⁴ x`, within
 * `e ω³` times the length of both factors. Pieces so grow longer as it dies. They take half of
 * the tolerance. When the swing stays within the other half, one more piece of `1 / ω` seconds
 * brings it to rest, which leaves neither it nor the swing beyond that half.
 *
 * @param from Second at which it starts, before which it is 0. `Infinity` when it never does.
 * @returns The swing, or the number of pieces where it takes more than a curve may have.
 */
export function writeDecay(
  { frequency, damping, start }: AutoMovieResolvedNumbers<IAutoMovieStagingAdditionDecay>,
  from: number,
  begin: number,
  end: number,
  tolerance: number,
): IAutoMovieStagedCurve | number {
  if (from < end) {
    const omega: number = 2 * Math.PI * frequency;
    const swing: Swing = prepareSwing(
      omega,
      damping,
      start === "displacement" ? 1 : 0,
      start === "displacement" ? 0 : 1,
    );
    const first: number = Math.max(from, begin);
    const [ofRate, ofValue]: readonly [number, number] = [
      4 * damping * (1 - 2 * damping * damping),
      4 * damping * damping - 1,
    ];
    const factor: number = Math.sqrt(ofRate * ofRate + ofValue * ofValue);
    const times: number[] = from > begin ? [begin, from] : [begin];
    const coefficients: number[] = from > begin ? [0, 0, 0, 0] : [];
    const cubic: Float64Array = new Float64Array(4);
    let second: number = first;
    let [value, rate]: readonly [number, number] = swing(second - from);
    while (second < end) {
      const size: number = Math.sqrt(
        rate * rate + omega * omega * value * value,
      );
      const rests: boolean = size / omega <= tolerance / 2;
      const seconds: number = rests
        ? 1 / omega
        : Math.sqrt(
            Math.sqrt(
              (192 * tolerance) / (size * omega * omega * omega * factor),
            ),
          );
      const next: number = second + seconds;
      if (times.length > MOST_PIECES || next <= second)
        return Math.ceil((end - first) / seconds);
      const [reached, speed]: readonly [number, number] = rests
        ? [0, 0]
        : swing(next - from);
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        cubic,
        0,
        next - second,
        value,
        rate,
        reached,
        speed,
      );
      coefficients.push(...cubic);
      times.push(next);
      if (rests) break;
      [second, value, rate] = [next, reached, speed];
    }
    return spanPieces(scalarPieces(times, coefficients), begin, end);
  }
  return constantPieces(0, begin, end);
}
