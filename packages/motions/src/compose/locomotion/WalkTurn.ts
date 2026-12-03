import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

/*
 * The pelvis's heading through a stepping gait, a curve through the headings
 * its footfalls give it: at each heel strike the pelvis faces midway between
 * the two feet it stands on, so neither hip turns further than the other.
 *
 * Between the knots the heading follows a monotone piecewise cubic (Fritsch and
 * Butland 1984): continuous with its rate, never overshooting a knot, and
 * constant wherever the knots are, so a straight walk keeps its heading.
 */
export class WalkTurn {
  /*
   * The spans between the knots, in order.
   */
  private readonly spans: readonly ISpan[];

  /*
   * The index of the span that holds a second, the later one at a shared knot.
   */
  private readonly spanAt: (t: number) => number;

  /*
   * The first and the last knot, between which the heading follows the curve.
   */
  private readonly ends: { readonly start: IKnot; readonly end: IKnot };

  /*
   * Parameter knots: The headings in degrees at ascending seconds, unwrapped so
   * neighbours never differ by a full turn; at least one.
   */
  public constructor(knots: readonly IKnot[]) {
    function slope(i: number): number {
      return (
        (knots[i + 1]!.yaw - knots[i]!.yaw) /
        Math.max(1e-9, knots[i + 1]!.time - knots[i]!.time)
      );
    }
    const rates: readonly number[] = knots.map(
      (_: unknown, i: number): number => {
        // The heading rests at both ends, and at any knot where it reverses.
        if (i === 0 || i === knots.length - 1) return 0;
        const before: number = slope(i - 1);
        const after: number = slope(i);
        if (before * after <= 0) return 0;

        // The weighted harmonic mean of the two slopes keeps each span monotone.
        const left: number = knots[i]!.time - knots[i - 1]!.time;
        const right: number = knots[i + 1]!.time - knots[i]!.time;
        const a: number = 2 * right + left;
        const b: number = right + 2 * left;
        return (a + b) / (a / before + b / after);
      },
    );
    this.spans = knots.slice(1).map(
      (knot: IKnot, i: number): ISpan => ({
        start: knots[i]!,
        end: knot,
        length: knot.time - knots[i]!.time,
        startRate: rates[i]!,
        endRate: rates[i + 1]!,
      }),
    );
    this.spanAt = AutoMovieEngineKeyframeSearch.prepareSegment(
      knots.length,
      (index: number): number => knots[index]!.time,
      "next",
    );
    this.ends = { start: knots[0]!, end: knots.at(-1)! };
  }

  /*
   * The heading at an instant, held at the first and last knots outside them.
   * Parameter t: The instant.
   * Returns: Degrees.
   */
  public at(t: number): number {
    const { start, end } = this.ends;
    if (t <= start.time) return start.yaw;
    if (t >= end.time) return end.yaw;
    const span: ISpan = this.spans[this.spanAt(t)]!;
    const h: number = span.length;
    if (h < 1e-9) return span.end.yaw;
    const u: number = (t - span.start.time) / h;
    const square: number = u ** 2;
    const cube: number = u ** 3;

    // The cubic Hermite basis over the span.
    return (
      (2 * cube - 3 * square + 1) * span.start.yaw +
      (cube - 2 * square + u) * h * span.startRate +
      (-2 * cube + 3 * square) * span.end.yaw +
      (cube - square) * h * span.endRate
    );
  }
}

/*
 * A heading of the curve at an instant, degrees.
 */
interface IKnot {
  time: number;
  yaw: number;
}

/*
 * The curve between two knots: its length in seconds and its rates at both
 * ends, degrees per second.
 */
interface ISpan {
  start: IKnot;
  end: IKnot;
  length: number;
  startRate: number;
  endRate: number;
}
