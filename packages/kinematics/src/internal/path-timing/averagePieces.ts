import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingStretch } from "./ITimingStretch";
import { trackPiece } from "./trackPiece";

/**
 * The mean of a course over a window of time that runs along it.
 *
 * Before its begin and behind its end the course goes on evenly. The change of the mean's
 * acceleration is the difference of the accelerations at both ends of the window over its
 * seconds, so a step of the acceleration becomes a ramp. Quadratic pieces become cubic
 * ones without an error, and the speeds at both ends stay.
 *
 * @param course Quadratic pieces.
 * @param stretch Where the mean begins, half a window before the course, and the speeds.
 * @param window Seconds of the window. The mean takes that much longer.
 */
export function averagePieces(
  { times, coefficients }: Pick<ITimingPieces, "times" | "coefficients">,
  { from, start, end }: Pick<ITimingStretch, "from" | "start" | "end">,
  window: number,
): Pick<ITimingPieces, "times" | "coefficients"> {
  const total: number = times[times.length - 1];
  // The state at a second, by the piece that holds another second near to it.
  const read = (
    second: number,
    near: number,
  ): readonly [place: number, rate: number, push: number] => {
    if (near <= 0) return [coefficients[0] + start * second, start, 0];
    const last: boolean = near >= total;
    const piece: number = last ? times.length - 2 : trackPiece(times, near);
    const at: number = (last ? total : second) - times[piece];
    const [place, rate, half]: readonly number[] = coefficients.slice(
      4 * piece,
      4 * piece + 3,
    );
    const there: number = place + at * (rate + at * half);
    return last
      ? [there + end * (second - total), end, 0]
      : [there, rate + 2 * at * half, 2 * half];
  };

  const knots: number[] = [0];
  const moved: readonly number[] = times.map(
    (second: number): number => second + window,
  );
  for (
    const knot of
    [...times, ...moved].sort((a: number, b: number): number => a - b)
  )
    if (knot - knots[knots.length -
      1] > SHORTEST_PIECE * total)
      knots.push(knot);
  knots[knots.length - 1] = total + window;

  const means: number[] = [];
  let place: number = from;
  for (let piece: number = 0; piece < knots.length - 1; ++piece) {
    const second: number = knots[piece];
    const length: number = knots[piece + 1] - second;
    const middle: number = second + length / 2;
    const ahead: readonly [number, number, number] = read(second, middle);
    const behind: readonly [number, number, number] = read(
      second - window,
      middle - window,
    );
    const rate: number = (ahead[0] - behind[0]) / window;
    const push: number = (ahead[1] - behind[1]) / window;
    const jerk: number = (ahead[2] - behind[2]) / window;
    means.push(place, rate, push / 2, jerk / 6);
    place += length * (rate + length * (push / 2 + (length * jerk) / 6));
  }
  return { times: knots, coefficients: means };
}

/** Shortest piece, a share of the whole time. A shorter one is left to its neighbour. */
const SHORTEST_PIECE = 1e-12;
