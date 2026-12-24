import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ICurveKnot } from "./ICurveKnot";
import { chainCurves } from "./chainCurves";
import { knotCurve } from "./knotCurve";
import { lengthOf } from "./lengthOf";
import { readKnot } from "./readKnot";

/** Which part of the tolerance a piece may miss by at its quarters. The other half is left to what lies between them. */
const SHARE: number = 1 / 2;

/**
 * Write a movement that is no cubic as cubics, or say where it has none.
 *
 * Each piece has the value and the rate of the movement at both ends. It is halved where it
 * misses the movement at a quarter by more than half the tolerance. No equation is solved,
 * and the miss falls with the fourth power of the length.
 *
 * @param read Gives the movement at a second, or says what is missing. The four numbers of an
 * attitude may come with either sign.
 * @param seconds Both ends and the seconds between them at which the movement has a knot, rising.
 * @param shortest Seconds below which nothing is halved any more.
 */
export function fitCurve(
  kind: IAutoMovieStagedCurve["kind"],
  read: (second: number, side: AutoMovieCompilerSide) => ICurveKnot | string,
  seconds: readonly number[],
  tolerance: number,
  shortest: number,
): IAutoMovieStagedCurve | string {
  const pieces: IAutoMovieStagedCurve[] = [];
  let near: readonly number[] | null = null;
  const look = (
    second: number,
    side: AutoMovieCompilerSide,
  ): ICurveKnot | string => {
    const found: ICurveKnot | string = read(second, side);
    if (typeof found === "string" || kind !== "attitude" || near === null)
      return found;
    if (
      near.reduce((sum: number, one: number, c: number): number => sum + one * found.value[c]!, 0) >=
      0
    )
      return found;
    const turned = (numbers: readonly number[]): number[] => numbers.map(
      (one: number): number => -one,
    );
    return { second, value: turned(found.value), rate: turned(found.rate) };
  };
  const lay = (
    from: ICurveKnot,
    end: number,
    side: AutoMovieCompilerSide,
  ): string | null => {
    near = from.value;
    const middle: ICurveKnot | string = look((from.second + end) / 2, "right");
    if (typeof middle === "string") return middle;
    // Each reading takes the side of the one before it, so a long turn keeps its direction.
    near = middle.value;
    const to: ICurveKnot | string = look(end, side);
    if (typeof to === "string") return to;
    const piece: IAutoMovieStagedCurve = knotCurve(kind, [from, to]);
    let fits: boolean = true;
    for (const share of [1 / 4, 1 / 2, 3 / 4]) {
      const at: ICurveKnot | string = share === 1 / 2
        ? middle
        : look(from.second + share * (end - from.second), "right");
      if (typeof at === "string") return at;
      const { value }: ICurveKnot = readKnot(piece, at.second, "right");
      fits &&=
        lengthOf(value.map((one: number, c: number): number => one - at.value[c]!)) <= SHARE * tolerance;
    }
    if (fits) {
      pieces.push(piece);
      near = to.value;
      return null;
    }
    if (end - from.second <= shortest)
      return `It changes too fast around ${from.second} s to be written within ${tolerance}.`;
    return lay(from, middle.second, "left") ?? lay({ ...middle }, end, side);
  };

  for (let index: number = 1; index < seconds.length; ++index) {
    const from: ICurveKnot | string = look(seconds[index - 1]!, "right");
    if (typeof from === "string") return from;
    const missing: string | null = lay(from, seconds[index]!, "left");
    if (missing !== null) return missing;
  }
  return chainCurves(pieces);
}
