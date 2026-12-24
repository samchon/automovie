import type { AutoMovieCompilerSide } from "@automovie/interface";

type State = Float64Array;

/** Where each reading of one step lies, from which side, and its weight. */
const STAGES: readonly (readonly [share: number, side: AutoMovieCompilerSide, weight: number])[] = [
  [0, "right", 1 / 6],
  [1 / 2, "right", 1 / 3],
  [1 / 2, "right", 1 / 3],
  [1, "left", 1 / 6],
];

/**
 * Prepare the way of some numbers whose rates depend on themselves and on the time.
 *
 * It is the step of Runge and Kutta with four readings. A part is halved until one step over
 * it and two over its halves agree within its share of the allowed error. What is found at a
 * cut is kept, and every second is reached from the cut before it, so an answer does not
 * depend on what was asked before.
 *
 * @param props.rates The rates at a second and side, or what is missing there.
 * @param props.begin The numbers at the first cut.
 * @param props.cuts Seconds at which the rates are not smooth, rising, with the begin and the end.
 * @param props.away How far two states are from each other.
 * @param props.allowed Greatest error over the whole time, by the same measure.
 * @param props.whole Seconds of that time.
 * @param props.shortest Seconds below which nothing is halved.
 * @returns The numbers at a second between the first and the last cut.
 */
export function prepareFlow(props: {
  readonly rates: (
    second: number,
    side: AutoMovieCompilerSide,
    state: State,
  ) => State | string;
  readonly begin: State;
  readonly cuts: readonly number[];
  readonly away: (one: State, other: State) => number;
  readonly allowed: number;
  readonly whole: number;
  readonly shortest: number;
}): (second: number) => State | string {
  const { rates, begin, cuts, away, allowed, whole, shortest } = props;
  const step = (start: number, end: number, state: State): State | string => {
    const size: number = end - start;
    const next: State = state.slice();
    let before: State = new Float64Array(state.length);
    for (const [share, side, weight] of STAGES) {
      const there: State = state.map(
        (value: number, index: number): number => value + share * size * before[index]!,
      );
      const found: State | string = rates(
        share === 1 ? end : start + share * size,
        side,
        there,
      );
      if (typeof found === "string") return found;
      found.forEach((rate: number, index: number): void => {
        next[index] = next[index]! + weight * size * rate;
      });
      before = found;
    }
    return next;
  };
  const advance = (
    start: number,
    end: number,
    state: State,
    once: State,
  ): State | string => {
    const middle: number = start + (end - start) / 2;
    const half: State | string = step(start, middle, state);
    if (typeof half === "string") return half;
    const twice: State | string = step(middle, end, half);
    if (typeof twice === "string") return twice;
    if (
      end - start <= shortest ||
      away(once, twice) <= allowed * ((end -
      start) /
      whole)
    )
      return twice;
    const left: State | string = advance(start, middle, state, half);
    if (typeof left === "string") return left;
    const right: State | string = step(middle, end, left);
    return typeof right === "string"
      ? right
      : advance(middle, end, left, right);
  };
  const reach = (start: number, end: number, state: State): State | string => {
    if (end <= start) return state;
    const once: State | string = step(start, end, state);
    return typeof once === "string" ? once : advance(start, end, state, once);
  };

  const known: State[] = [begin];
  return (second: number): State | string => {
    let cut: number = 0;
    while (cut + 1 < cuts.length && cuts[cut + 1]! <= second) {
      if (known.length === cut + 1) {
        const next: State | string = reach(
          cuts[cut]!,
          cuts[cut + 1]!,
          known[cut]!,
        );
        if (typeof next === "string") return next;
        known.push(next);
      }
      ++cut;
    }
    return reach(cuts[cut]!, second, known[cut]!);
  };
}
