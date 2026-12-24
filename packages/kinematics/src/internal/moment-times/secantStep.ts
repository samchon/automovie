import type { ISecondsTry } from "./ISecondsTry";

/** Part of a change that has to be new for a try to teach something beside later ones. */
const NEW_SHARE = 1 / 1024;

/**
 * The step from the best try to where nothing would be missed, by the slope that the other
 * tries show.
 *
 * Between two tries the miss is taken to change evenly. The mixture of all tries that misses
 * least is one step from its answer. Without another try the step is the miss itself.
 *
 * @param base The best try.
 * @param taught The others, the latest first. One that tells nothing new beside the later
 *   ones is left out.
 * @param read Numbers of the moments whose misses count.
 * @reference H. F. Walker, P. Ni, "Anderson acceleration for fixed-point iterations", SIAM J. Numer. Anal. 49, 2011, 1715-1735, cited from general knowledge, not opened: the least miss over differences of earlier tries. Departure: the differences are made perpendicular from the latest one on, in place of a QR factorization that is kept and changed.
 */
export function secantStep(
  base: ISecondsTry<unknown>,
  taught: readonly ISecondsTry<unknown>[],
  read: readonly number[],
): Float64Array {
  const dot = (a: Float64Array, b: Float64Array): number =>
    read.reduce(
      (sum: number, moment: number): number => sum + a[moment] * b[moment],
      0,
    );
  const take = (
    from: Float64Array,
    share: number,
    what: Float64Array,
  ): void => {
    for (let moment: number = 0; moment < from.length; ++moment)
      from[moment] -= share * what[moment];
  };
  const known: { readonly turn: Float64Array; readonly way: Float64Array }[] = [];
  for (const { seconds, miss } of taught) {
    const turn: Float64Array = miss.map(
      (second: number, moment: number): number => second - base.miss[moment],
    );
    const way: Float64Array = turn.map(
      (second: number, moment: number): number => second + seconds[moment] - base.seconds[moment],
    );
    const whole: number = Math.sqrt(dot(turn, turn));
    for (const one of known) {
      const share: number = dot(turn, one.turn);
      take(turn, share, one.turn);
      take(way, share, one.way);
    }
    const left: number = Math.sqrt(dot(turn, turn));
    if (left > whole * NEW_SHARE)
      known.push({ turn: turn.map((second: number): number => second / left), way: way.map((
        second: number,
      ): number => second / left) });
  }
  const step: Float64Array = base.miss.slice();
  for (const { turn, way } of known) take(step, dot(base.miss, turn), way);
  return step;
}
