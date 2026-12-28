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
  heldEnd = false,
): IAutoMovieStagedCurve | string {
  const pieces: IAutoMovieStagedCurve[] = [];
  let near: readonly number[] | null = null;
  const align = (
    knot: ICurveKnot,
    against: readonly number[] | null,
  ): ICurveKnot => {
    if (kind !== "attitude" || against === null) return knot;
    if (
      against.reduce((sum: number, one: number, c: number): number => sum + one * knot.value[c]!, 0) >=
      0
    )
      return knot;
    return {
      second: knot.second,
      value: knot.value.map((one: number): number => -one),
      rate: knot.rate.map((one: number): number => -one),
    };
  };
  const look = (
    second: number,
    side: AutoMovieCompilerSide,
    against: readonly number[] | null,
  ): ICurveKnot | string => {
    const found: ICurveKnot | string = read(second, side);
    return typeof found === "string" ? found : align(found, against);
  };
  const lay = (
    from: ICurveKnot,
    to: ICurveKnot,
    preMid: ICurveKnot | null,
  ): string | null => {
    const middle: ICurveKnot | string = preMid !== null
      ? align(preMid, from.value)
      : look((from.second + to.second) / 2, "right", from.value);
    if (typeof middle === "string") return middle;
    // Each reading takes the side of the one before it, so a long turn keeps its direction.
    const endKnot: ICurveKnot = align(to, middle.value);
    const piece: IAutoMovieStagedCurve = knotCurve(kind, [from, endKnot]);
    const quarter: ICurveKnot | string = look(
      from.second + (endKnot.second - from.second) / 4,
      "right",
      from.value,
    );
    if (typeof quarter === "string") return quarter;
    const threeQuarter: ICurveKnot | string = look(
      from.second + (3 * (endKnot.second - from.second)) / 4,
      "right",
      middle.value,
    );
    if (typeof threeQuarter === "string") return threeQuarter;
    let fits: boolean = true;
    for (const at of [quarter, middle, threeQuarter]) {
      const { value }: ICurveKnot = readKnot(piece, at.second, "right");
      fits &&=
        lengthOf(value.map((one: number, c: number): number => one - at.value[c]!)) <= SHARE * tolerance;
    }
    if (fits) {
      pieces.push(piece);
      near = endKnot.value;
      return null;
    }
    if (endKnot.second - from.second <= shortest)
      return `It changes too fast around ${from.second} s to be written within ${tolerance}.`;
    const midLeft: ICurveKnot | string = look(
      middle.second,
      "left",
      from.value,
    );
    if (typeof midLeft === "string") return midLeft;
    return lay(from, midLeft, quarter) ??
      lay({ ...middle }, endKnot, threeQuarter);
  };

  for (let index: number = 1; index < seconds.length; ++index) {
    const from: ICurveKnot | string = look(seconds[index - 1]!, "right", near);
    if (typeof from === "string") return from;
    const to: ICurveKnot | string = look(seconds[index]!, "left", from.value);
    if (typeof to === "string") return to;
    const missing: string | null = lay(from, to, null);
    if (missing !== null) return missing;
  }
  const curve = chainCurves(pieces);
  if (!heldEnd) return curve;
  const last = look(seconds.at(-1)!, "right", near);
  return typeof last === "string" ? last : { ...curve, terminal: Float64Array.from(last.value) };
}
